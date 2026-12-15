/* -------------------------------------------------------------
 * ASK PRANITH — MODULAR RULE-BASED PORTFOLIO ASSISTANT
 * Loads data/portfolio-kb.json and matches recruiter/visitor queries
 * using weighted phrase & keyword scoring. Designed with a pluggable
 * provider interface so an LLM + RAG backend can replace
 * RuleBasedAssistantProvider later via window.AskPranith.setProvider().
 * ------------------------------------------------------------- */
(function initAskPranith() {
  const KB_URL = 'data/portfolio-kb.json';
  const WHATSAPP_URL =
    'https://wa.me/919052576945?text=' +
    encodeURIComponent('Hello Pranith, I visited your portfolio and would like to connect.');

  const ACTION_META = {
    resume: {
      id: 'resume',
      label: 'View Resume',
      type: 'button'
    },
    projects: {
      id: 'projects',
      label: 'Explore Projects',
      type: 'button'
    },
    whatsapp: {
      id: 'whatsapp',
      label: 'Contact via WhatsApp ↗',
      type: 'link',
      href: WHATSAPP_URL
    }
  };

  // Minimal offline fallback used only when file:// preview blocks fetch()
  const FALLBACK_KB = {
    meta: {
      assistantName: 'Ask Pranith',
      mode: 'rule-based',
      owner: 'Mugala Sai Pranith'
    },
    suggestedQuestions: [
      'Experience & current role',
      'Core technical skills',
      'Enterprise projects',
      'Personal projects',
      'Certifications',
      'Education',
      'How to contact or view resume?'
    ],
    fallback: {
      text: "I'm a rule-based portfolio assistant focused on Mugala Sai Pranith's verified background. Try asking about his experience, skills, projects, certifications, education, resume, or contact details.",
      actions: ['resume', 'projects', 'whatsapp']
    },
    intents: [
      {
        id: 'greeting',
        phrases: ['hi', 'hello', 'hey', 'good morning', 'good afternoon', 'good evening'],
        keywords: ['hi', 'hello', 'hey', 'greetings'],
        answer:
          "Hello! I'm Ask Pranith, a rule-based portfolio assistant. Ask me about Mugala Sai Pranith's 4+ years of Java backend experience, Spring Boot & Microservices stack, enterprise case studies, certifications, education, or resume.",
        actions: ['resume', 'projects', 'whatsapp']
      },
      {
        id: 'about_assistant',
        phrases: ['who are you', 'are you ai', 'how do you work', 'rule based', 'chatbot'],
        keywords: ['assistant', 'bot', 'chatbot', 'ai', 'rag', 'llm', 'rule', 'who'],
        answer:
          "I am Ask Pranith, a lightweight rule-based portfolio assistant powered by structured portfolio JSON data. No external APIs or paid services are used — every answer reflects Mugala Sai Pranith's verified portfolio.",
        actions: ['projects', 'whatsapp']
      },
      {
        id: 'overview',
        phrases: ['about pranith', 'tell me about', 'introduce', 'who is pranith', 'summary', 'profile'],
        keywords: ['about', 'summary', 'profile', 'bio', 'overview', 'engineer', 'pranith'],
        answer:
          'Mugala Sai Pranith is a Java Backend Engineer based in Hyderabad, India with 4+ years of experience building scalable, secure enterprise applications using Java, Spring Boot, Microservices, REST APIs, event-driven systems (Apache Kafka, Azure Service Bus), and SQL/cloud databases.',
        actions: ['resume', 'projects']
      },
      {
        id: 'experience',
        phrases: ['work experience', 'current role', 'tiger analytics', 'capgemini'],
        keywords: ['experience', 'career', 'work', 'company', 'tiger', 'capgemini', 'years'],
        answer:
          'Pranith has 4+ years of backend engineering experience across Tiger Analytics (Feb 2025 – Present: PepsiCo GRIR Platform & Zebra WFM Migration) and Capgemini (Mar 2022 – Jan 2025: TCL Optimus ERP & Ruckkus Hiring Module).',
        actions: ['projects', 'resume']
      },
      {
        id: 'skills',
        phrases: ['technical skills', 'tech stack', 'spring boot'],
        keywords: ['skills', 'stack', 'java', 'spring', 'boot', 'kafka', 'postgresql', 'alloydb', 'python', 'learning'],
        answer:
          'Core stack: Java 8/17/21, Spring Boot, Spring MVC, JPA/Hibernate, Microservices, REST APIs, Apache Kafka, Azure Service Bus, PostgreSQL, AlloyDB, SQL Server, MySQL, DB2, Docker, Azure, GCP, Jenkins, Spring Security, JUnit, and Mockito. Currently learning Python, FastAPI, Generative AI, RAG, MCP, and Agentic AI.',
        actions: ['projects', 'resume']
      },
      {
        id: 'projects_overview',
        phrases: ['all projects', 'his projects', 'your projects'],
        keywords: ['projects', 'project', 'built', 'work'],
        answer:
          'Enterprise projects: PepsiCo — GRIR Platform, Zebra — WFM Migration (40% faster reports), TCL — Optimus ERP, and Ruckkus — Hiring Module.\n\nPersonal builds: Reservation Management System (Featured) and Task Management System using Java & Spring Boot.',
        actions: ['projects', 'resume']
      },
      {
        id: 'enterprise_projects',
        phrases: ['enterprise projects', 'case studies', 'pepsico', 'grir', 'zebra', 'wfm', 'optimus', 'ruckkus'],
        keywords: ['enterprise', 'case', 'pepsico', 'grir', 'zebra', 'wfm', 'optimus', 'tcl', 'ruckkus'],
        answer:
          'Enterprise projects include PepsiCo GRIR Platform (Spring Boot & Azure Service Bus microservices), Zebra WFM Migration (DB2 to Google Cloud AlloyDB, 40% faster report generation), TCL Optimus ERP (multi-module REST APIs & PostgreSQL/MySQL), and Ruckkus Hiring Module (Spring Security RBAC).',
        actions: ['projects', 'resume']
      },
      {
        id: 'personal_projects',
        phrases: ['personal projects', 'open source', 'reservation management', 'task management'],
        keywords: ['personal', 'reservation', 'task', 'github', 'repo', 'repository'],
        answer:
          'Personal GitHub builds include Reservation Management System (Featured, Spring Boot + H2/MySQL) and Task Management System (Spring Boot + Spring Security + MySQL).',
        actions: ['projects']
      },
      {
        id: 'certifications',
        phrases: ['google cloud certified', 'cloud digital leader', 'capgemini ocean'],
        keywords: ['certification', 'certifications', 'certified', 'certificate', 'credential', 'google', 'ocean'],
        answer:
          'Certifications: Google Cloud Certified — Cloud Digital Leader (Issued 13 Feb 2024 · Expires 13 Feb 2027) and Capgemini Java – Core Java (OCEAN Program · Practitioner · Grade A5 · Issued Dec 2023).',
        actions: ['resume']
      },
      {
        id: 'education',
        phrases: ['b.tech', 'btech', 'degree', 'college', 'cgpa'],
        keywords: ['education', 'degree', 'btech', 'engineering', 'college', 'cgpa', 'eee', 'intermediate', 'ssc'],
        answer:
          'Education: B.Tech in Electrical & Electronics Engineering (Sree Chaitanya Institute Of Technological Sciences, June 2021, 8.2/10 CGPA), Intermediate MPC (9.0/10 CGPA), and SSC (8.2/10 CGPA).',
        actions: ['resume']
      },
      {
        id: 'resume',
        phrases: ['view resume', 'download resume'],
        keywords: ['resume', 'cv', 'pdf', 'download'],
        answer:
          "You can preview Mugala Sai Pranith's resume in the portfolio PDF viewer or download Mugala_Sai_Pranith_Resume.pdf.",
        actions: ['resume']
      },
      {
        id: 'contact',
        phrases: ['how to contact', 'contact details'],
        keywords: ['contact', 'email', 'whatsapp', 'linkedin', 'github', 'location', 'hyderabad'],
        answer:
          'Reach Mugala Sai Pranith (Hyderabad, India · IST) at saipranithsunny@gmail.com, WhatsApp (+91 9052576945), LinkedIn (linkedin.com/in/pranith0418/), or GitHub (github.com/Msaipranith).',
        actions: ['whatsapp', 'resume']
      }
    ]
  };

  function normalizeText(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[^\w\s.+/-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function tokenize(normalized) {
    const rawTokens = normalized.split(/[\s/]+/).filter(Boolean);
    const expanded = new Set();
    rawTokens.forEach(tok => {
      expanded.add(tok);
      const dotless = tok.replace(/\./g, '');
      if (dotless) expanded.add(dotless);
    });
    return Array.from(expanded);
  }

  /**
   * Rule-based weighted keyword & phrase matcher.
   * Implements the same async ask(query, history, kb) contract expected from an
   * LLM / RAG backend provider so it can be swapped in without UI changes.
   */
  class RuleBasedAssistantProvider {
    async ask(query, _history, kb) {
      const normalized = normalizeText(query);
      if (!normalized) {
        return {
          text: kb.fallback.text,
          actions: kb.fallback.actions || [],
          intentId: 'fallback',
          confidence: 0,
          mode: 'rule-based'
        };
      }

      const tokens = tokenize(normalized);
      let bestIntent = null;
      let bestScore = 0;

      (kb.intents || []).forEach(intent => {
        let score = 0;

        (intent.phrases || []).forEach(phrase => {
          const cleanPhrase = normalizeText(phrase);
          if (cleanPhrase && normalized.includes(cleanPhrase)) {
            score += 4;
          }
        });

        (intent.keywords || []).forEach(kw => {
          const cleanKw = normalizeText(kw);
          if (!cleanKw) return;
          if (tokens.includes(cleanKw)) {
            score += 2;
          } else if (cleanKw.length >= 5 && tokens.some(t => t.startsWith(cleanKw) || cleanKw.startsWith(t) && t.length >= 4)) {
            score += 1;
          }
        });

        if (score > bestScore) {
          bestScore = score;
          bestIntent = intent;
        }
      });

      if (!bestIntent || bestScore === 0) {
        return {
          text: kb.fallback.text,
          actions: kb.fallback.actions || ['resume', 'projects', 'whatsapp'],
          intentId: 'fallback',
          confidence: 0,
          mode: 'rule-based'
        };
      }

      return {
        text: bestIntent.answer,
        actions: bestIntent.actions || [],
        intentId: bestIntent.id,
        confidence: Math.min(1, bestScore / 6),
        mode: 'rule-based'
      };
    }
  }

  async function loadKnowledgeBase() {
    if (window.location.protocol === 'file:') {
      return FALLBACK_KB;
    }
    try {
      const res = await fetch(KB_URL, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json && Array.isArray(json.intents)) {
        return json;
      }
    } catch (_) {
      // Fallback safely without throwing console errors
    }
    return FALLBACK_KB;
  }

  function formatTime(date) {
    try {
      return new Intl.DateTimeFormat([], { hour: '2-digit', minute: '2-digit' }).format(date);
    } catch (_) {
      const h = String(date.getHours()).padStart(2, '0');
      const m = String(date.getMinutes()).padStart(2, '0');
      return `${h}:${m}`;
    }
  }

  function setupWidget() {
    const root = document.getElementById('ask-pranith-root');
    const launcher = document.getElementById('ask-pranith-launcher');
    const panel = document.getElementById('ask-pranith-panel');
    const closeBtn = document.getElementById('ask-pranith-close');
    const clearBtn = document.getElementById('ask-pranith-clear');
    const messagesEl = document.getElementById('ask-pranith-messages');
    const suggestionsEl = document.getElementById('ask-pranith-suggestions');
    const form = document.getElementById('ask-pranith-form');
    const input = document.getElementById('ask-pranith-input');

    if (!root || !launcher || !panel || !closeBtn || !clearBtn || !messagesEl || !suggestionsEl || !form || !input) {
      return;
    }

    let kbPromise = null;
    let provider = new RuleBasedAssistantProvider();
    let history = [];
    let isBusy = false;
    let isOpen = false;
    let initializedWelcome = false;

    function getKb() {
      if (!kbPromise) kbPromise = loadKnowledgeBase();
      return kbPromise;
    }

    function scrollToBottom(smooth = true) {
      requestAnimationFrame(() => {
        const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (typeof messagesEl.scrollTo === 'function') {
          messagesEl.scrollTo({
            top: messagesEl.scrollHeight,
            behavior: !smooth || reduced ? 'auto' : 'smooth'
          });
        } else {
          messagesEl.scrollTop = messagesEl.scrollHeight;
        }
      });
    }

    function appendLabeledText(parentEl, rawLine) {
      const colonIdx = rawLine.indexOf(':');
      const hasSafePrefix =
        colonIdx > 1 &&
        colonIdx <= 44 &&
        !/^https?$/i.test(rawLine.slice(0, colonIdx).trim());

      if (hasSafePrefix) {
        const strong = document.createElement('strong');
        strong.className = 'ask-msg-strong';
        strong.textContent = rawLine.slice(0, colonIdx + 1);
        parentEl.appendChild(strong);
        parentEl.appendChild(document.createTextNode(rawLine.slice(colonIdx + 1)));
      } else {
        parentEl.textContent = rawLine;
      }
    }

    function renderFormattedContent(text, container) {
      const content = document.createElement('div');
      content.className = 'ask-msg-content';

      const lines = String(text || '').split(/\r?\n/);
      let currentList = null;
      let currentOrdered = false;

      function flushList() {
        if (currentList) {
          content.appendChild(currentList);
          currentList = null;
          currentOrdered = false;
        }
      }

      lines.forEach(line => {
        const trimmed = line.trim();
        if (!trimmed) {
          flushList();
          return;
        }

        const bulletMatch = trimmed.match(/^(?:[•\-])\s+(.+)$/);
        const orderedMatch = trimmed.match(/^\d+\.\s+(.+)$/);

        if (bulletMatch || orderedMatch) {
          const isOrdered = Boolean(orderedMatch);
          if (!currentList || currentOrdered !== isOrdered) {
            flushList();
            currentList = document.createElement(isOrdered ? 'ol' : 'ul');
            currentList.className = isOrdered
              ? 'ask-msg-list ask-msg-list--ordered'
              : 'ask-msg-list';
            currentOrdered = isOrdered;
          }
          const li = document.createElement('li');
          appendLabeledText(li, (orderedMatch || bulletMatch)[1]);
          currentList.appendChild(li);
          return;
        }

        flushList();
        const para = document.createElement('p');
        para.className = 'ask-msg-para';
        appendLabeledText(para, trimmed);
        content.appendChild(para);
      });

      flushList();
      container.appendChild(content);
    }

    function executeAction(actionId) {
      if (actionId === 'resume') {
        if (window.innerWidth < 640) closePanel();
        const resumeTrigger = document.querySelector('[data-resume-preview]');
        if (resumeTrigger) resumeTrigger.click();
        return;
      }

      if (actionId === 'projects') {
        if (window.innerWidth < 640) closePanel();
        const target = document.getElementById('selected-projects');
        if (!target) return;
        const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!reduced && window.__portfolioLenis && typeof window.__portfolioLenis.scrollTo === 'function') {
          window.__portfolioLenis.scrollTo(target, { offset: 0, duration: 1.1 });
        } else {
          target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
        }
      }
    }

    function renderActionButton(actionId) {
      const meta = ACTION_META[actionId];
      if (!meta) return null;

      if (meta.type === 'link') {
        const a = document.createElement('a');
        a.href = meta.href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.className = 'ask-msg-action-btn';
        a.textContent = meta.label;
        return a;
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ask-msg-action-btn';
      btn.textContent = meta.label;
      btn.addEventListener('click', () => executeAction(meta.id));
      return btn;
    }

    function appendMessage(role, text, actions) {
      const msgRow = document.createElement('div');
      msgRow.className = `ask-msg ask-msg--${role}`;

      const bubble = document.createElement('div');
      bubble.className = 'ask-msg-bubble';

      if (role === 'bot') {
        renderFormattedContent(text, bubble);
      } else {
        const body = document.createElement('p');
        body.className = 'ask-msg-text';
        body.textContent = text;
        bubble.appendChild(body);
      }

      if (Array.isArray(actions) && actions.length > 0) {
        const actionRow = document.createElement('div');
        actionRow.className = 'ask-msg-actions';
        actions.forEach(actionId => {
          const btn = renderActionButton(actionId);
          if (btn) actionRow.appendChild(btn);
        });
        if (actionRow.children.length > 0) {
          bubble.appendChild(actionRow);
        }
      }

      const time = document.createElement('span');
      time.className = 'ask-msg-time';
      time.textContent = formatTime(new Date());

      msgRow.appendChild(bubble);
      msgRow.appendChild(time);
      messagesEl.appendChild(msgRow);
      scrollToBottom(true);
    }

    function showTypingIndicator() {
      const row = document.createElement('div');
      row.className = 'ask-msg ask-msg--bot ask-typing-row';
      row.setAttribute('aria-hidden', 'true');

      const bubble = document.createElement('div');
      bubble.className = 'ask-msg-bubble ask-typing-bubble';

      for (let i = 0; i < 3; i++) {
        const dot = document.createElement('span');
        dot.className = 'ask-typing-dot';
        bubble.appendChild(dot);
      }

      row.appendChild(bubble);
      messagesEl.appendChild(row);
      scrollToBottom();
      return row;
    }

    function renderSuggestions(list) {
      suggestionsEl.textContent = '';
      (list || []).forEach(question => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'ask-suggestion-chip';
        chip.textContent = question;
        chip.addEventListener('click', () => {
          submitQuery(question);
        });
        suggestionsEl.appendChild(chip);
      });
    }

    async function renderWelcome() {
      const kb = await getKb();
      messagesEl.textContent = '';
      history = [];
      appendMessage(
        'bot',
        "Hi! I'm Ask Pranith, a rule-based portfolio assistant using Mugala Sai Pranith's verified portfolio data. Ask about experience, skills, projects, certifications, education, or resume.",
        []
      );
      renderSuggestions(kb.suggestedQuestions);
      initializedWelcome = true;
    }

    async function submitQuery(rawText) {
      const cleanQuery = String(rawText || '').trim();
      if (!cleanQuery || isBusy) return;

      isBusy = true;
      input.value = '';
      appendMessage('user', cleanQuery);
      history.push({ role: 'user', content: cleanQuery });

      const typingEl = showTypingIndicator();
      const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const delayMs = reduced ? 60 : 380;

      try {
        const kb = await getKb();
        const [reply] = await Promise.all([
          provider.ask(cleanQuery, history, kb),
          new Promise(resolve => setTimeout(resolve, delayMs))
        ]);

        if (typingEl.parentNode) typingEl.parentNode.removeChild(typingEl);
        appendMessage('bot', reply.text, reply.actions);
        history.push({ role: 'assistant', content: reply.text, intentId: reply.intentId });
      } catch (_) {
        if (typingEl.parentNode) typingEl.parentNode.removeChild(typingEl);
        appendMessage(
          'bot',
          'Something went wrong reading the local knowledge base. Please use the quick actions below to explore the portfolio.',
          ['resume', 'projects', 'whatsapp']
        );
      } finally {
        isBusy = false;
        input.focus();
      }
    }

    function openPanel() {
      isOpen = true;
      root.classList.add('is-open');
      document.documentElement.classList.add('ask-open');
      panel.removeAttribute('inert');
      panel.setAttribute('aria-hidden', 'false');
      launcher.setAttribute('aria-expanded', 'true');
      if (!initializedWelcome) {
        renderWelcome();
      } else {
        scrollToBottom(false);
      }
      setTimeout(() => {
        if (isOpen) input.focus();
      }, 180);
    }

    function closePanel() {
      isOpen = false;
      root.classList.remove('is-open');
      document.documentElement.classList.remove('ask-open');
      panel.setAttribute('aria-hidden', 'true');
      panel.setAttribute('inert', '');
      launcher.setAttribute('aria-expanded', 'false');
      launcher.focus();
    }

    launcher.addEventListener('click', () => {
      if (isOpen) {
        closePanel();
      } else {
        openPanel();
      }
    });

    closeBtn.addEventListener('click', closePanel);
    clearBtn.addEventListener('click', () => {
      if (isBusy) return;
      renderWelcome();
      input.focus();
    });

    // Bind persistent quick actions in widget bar
    root.querySelectorAll('[data-ask-quick]').forEach(btn => {
      btn.addEventListener('click', () => {
        const action = btn.getAttribute('data-ask-quick');
        executeAction(action);
      });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      submitQuery(input.value);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen) {
        closePanel();
      }
    });

    // Public modular hook for upgrading rule-based matcher to LLM + RAG provider
    window.AskPranith = {
      open: openPanel,
      close: closePanel,
      setProvider(customProvider) {
        if (customProvider && typeof customProvider.ask === 'function') {
          provider = customProvider;
        }
      },
      getMode() {
        return provider instanceof RuleBasedAssistantProvider ? 'rule-based' : 'custom';
      }
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupWidget);
  } else {
    setupWidget();
  }
})();
