/**
 * Portfolio Contact Form Handler — Google Apps Script Web App
 *
 * Stores validated inquiries in Google Sheets (Timestamp, Name, Email,
 * Subject, Message, Status) and sends an email notification with Reply-To
 * set to the visitor's email address.
 */

const SHEET_NAME = 'ContactSubmissions';
const RECIPIENT_EMAIL = 'saipranithsunny@gmail.com';
const HEADERS = ['Timestamp', 'Name', 'Email', 'Subject', 'Message', 'Status'];

const DUPLICATE_TTL_SECONDS = 300; // 5 minutes
const RATE_LIMIT_TTL_SECONDS = 600; // 10 minutes
const RATE_LIMIT_MAX_REQUESTS = 5;

const LIMITS = {
  nameMin: 2,
  nameMax: 100,
  emailMax: 150,
  subjectMin: 3,
  subjectMax: 160,
  messageMin: 10,
  messageMax: 2000
};

/**
 * Health check endpoint for verifying deployment availability.
 */
function doGet() {
  return jsonResponse({
    ok: true,
    service: 'portfolio-contact-form',
    status: 'ready'
  });
}

/**
 * Handles CORS-safe POST submissions from GitHub Pages (text/plain JSON or form-encoded).
 */
function doPost(e) {
  const lock = LockService.getScriptLock();

  try {
    lock.waitLock(10000);

    const payload = parsePayload(e);
    const honeypot = cleanSingleLine(payload.honeypot || payload._honey || '', 100);
    if (honeypot) {
      return jsonResponse({ ok: false, code: 'SPAM_DETECTED', message: 'Submission rejected.' });
    }

    const name = cleanSingleLine(payload.name || '', LIMITS.nameMax);
    const email = cleanSingleLine(payload.email || '', LIMITS.emailMax).toLowerCase();
    const subject = cleanSingleLine(payload.subject || '', LIMITS.subjectMax);
    const message = cleanMultiline(payload.message || '', LIMITS.messageMax);

    const validationError = validateFields(name, email, subject, message);
    if (validationError) {
      return jsonResponse({ ok: false, code: 'VALIDATION_ERROR', message: validationError });
    }

    const cache = CacheService.getScriptCache();
    const rateKey = 'rate_' + sha256Hex(email);
    const recentCount = Number(cache.get(rateKey) || '0');
    if (recentCount >= RATE_LIMIT_MAX_REQUESTS) {
      return jsonResponse({
        ok: false,
        code: 'RATE_LIMITED',
        message: 'Too many submissions in a short period. Please wait a few minutes or email directly.'
      });
    }

    const dupKey = 'dup_' + sha256Hex(email + '|' + subject.toLowerCase() + '|' + message.replace(/\s+/g, ' ').trim());
    if (cache.get(dupKey)) {
      return jsonResponse({
        ok: false,
        code: 'DUPLICATE',
        message: 'This message was already submitted recently.'
      });
    }

    const sheet = getOrInitSheet();
    const timestamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Kolkata', 'yyyy-MM-dd HH:mm:ss z');
    const rowIndex = sheet.getLastRow() + 1;

    sheet.getRange(rowIndex, 1, 1, HEADERS.length).setValues([[
      sanitizeForSheet(timestamp),
      sanitizeForSheet(name),
      sanitizeForSheet(email),
      sanitizeForSheet(subject),
      sanitizeForSheet(message),
      'Saved'
    ]]);

    let emailSent = false;
    let finalStatus = 'Saved (Email Not Sent)';

    try {
      if (MailApp.getRemainingDailyQuota() > 0) {
        const emailSubject = `[Portfolio Contact] ${subject}`;
        const plainBody = [
          'New portfolio inquiry received:',
          '',
          `Timestamp: ${timestamp}`,
          `Name: ${name}`,
          `Email: ${email}`,
          `Subject: ${subject}`,
          '',
          'Message:',
          message
        ].join('\n');

        MailApp.sendEmail({
          to: RECIPIENT_EMAIL,
          replyTo: email,
          subject: emailSubject,
          body: plainBody
        });
        emailSent = true;
        finalStatus = 'Notified';
      }
    } catch (mailErr) {
      finalStatus = 'Saved (Mail Error)';
    }

    sheet.getRange(rowIndex, 6).setValue(finalStatus);
    cache.put(dupKey, '1', DUPLICATE_TTL_SECONDS);
    cache.put(rateKey, String(recentCount + 1), RATE_LIMIT_TTL_SECONDS);

    return jsonResponse({
      ok: true,
      status: finalStatus,
      emailNotified: emailSent,
      message: 'Thank you! Your message has been received and saved.'
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      code: 'SERVER_ERROR',
      message: 'Unable to process your submission right now. Please try again later.'
    });
  } finally {
    try {
      lock.releaseLock();
    } catch (_) {}
  }
}

function parsePayload(e) {
  if (!e) return {};
  if (e.postData && typeof e.postData.contents === 'string' && e.postData.contents.trim()) {
    try {
      const parsed = JSON.parse(e.postData.contents);
      if (parsed && typeof parsed === 'object') return parsed;
    } catch (_) {}
  }
  return e.parameter && typeof e.parameter === 'object' ? e.parameter : {};
}

function cleanSingleLine(val, maxLen) {
  return String(val || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function cleanMultiline(val, maxLen) {
  return String(val || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim()
    .slice(0, maxLen);
}

function validateFields(name, email, subject, message) {
  if (name.length < LIMITS.nameMin || name.length > LIMITS.nameMax) {
    return `Name must be between ${LIMITS.nameMin} and ${LIMITS.nameMax} characters.`;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > LIMITS.emailMax) {
    return 'Please provide a valid email address.';
  }
  if (subject.length < LIMITS.subjectMin || subject.length > LIMITS.subjectMax) {
    return `Subject must be between ${LIMITS.subjectMin} and ${LIMITS.subjectMax} characters.`;
  }
  if (message.length < LIMITS.messageMin || message.length > LIMITS.messageMax) {
    return `Message must be between ${LIMITS.messageMin} and ${LIMITS.messageMax} characters.`;
  }
  return '';
}

/**
 * Neutralizes spreadsheet formula injection (leading =, +, -, @, tab, CR).
 */
function sanitizeForSheet(val) {
  const str = String(val || '');
  if (/^[=+\-@\t\r]/.test(str)) {
    return "'" + str;
  }
  return str;
}

function getOrInitSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function sha256Hex(input) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(input), Utilities.Charset.UTF_8);
  return bytes.map(b => ((b < 0 ? b + 256 : b).toString(16)).padStart(2, '0')).join('');
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

