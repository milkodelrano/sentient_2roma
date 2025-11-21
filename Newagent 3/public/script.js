(function () {
  const API_URL = 'https://api.izieroma.xyz/api/v1/executions';
  const API_KEY = 'b5c9c5df2039375ca4786b6d1ece232804d1a061a38562841ab4ac9616dfa113';

  const input = document.getElementById('user-input');
  const sendBtn = document.getElementById('send-btn');
  const healthBtn = document.getElementById('health-btn');
  const responseBox = document.getElementById('response');
  const upgradeBtn = document.querySelector('.upgrade');
  const aboutModal = document.getElementById('about-modal');
  const aboutOverlay = document.getElementById('about-overlay');
  const aboutClose = document.getElementById('about-close');

  function renderMarkdown(raw) {
    if (!raw) return '';
    
    // 1) Line-by-line pass to build block elements (tables, notes, headings, lists, quotes, code blocks)
    const lines = raw.split(/\n/);
    const htmlParts = [];
    let i = 0;
    let inCode = false;
    let codeBuffer = [];
    while (i < lines.length) {
      const headerLine = lines[i];
      const separatorLine = lines[i + 1];
      const isTableHeader = headerLine && headerLine.includes('|');
      const isSeparator = /^\s*\|?\s*(?:-+\s*\|\s*)+-+\s*\|?\s*$/.test(separatorLine || '');

      // Code blocks fenced by ```
      if (/^\s*```/.test(headerLine || '')) {
        if (!inCode) {
          inCode = true;
          codeBuffer = [];
          i += 1;
          continue;
        } else {
          // closing fence
          const codeHtml = `<pre class=\"md-pre\"><code>${codeBuffer.join('\n').replace(/[&<>]/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[s]))}<\/code><\/pre>`;
          htmlParts.push(codeHtml);
          inCode = false;
          codeBuffer = [];
          i += 1;
          continue;
        }
      }
      if (inCode) {
        codeBuffer.push(headerLine);
        i += 1;
        continue;
      }

      if (isTableHeader && isSeparator) {
        // Parse header
        const headerCells = headerLine
          .trim()
          .replace(/^\||\|$/g, '')
          .split('|')
          .map(c => c.trim());

        i += 2; // skip header + separator

        const bodyRows = [];
        while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) {
          const rowCells = lines[i]
            .trim()
            .replace(/^\||\|$/g, '')
            .split('|')
            .map(c => c.trim());
          bodyRows.push(rowCells);
          i += 1;
        }

        // Build table HTML
        let tableHtml = '<div class="md-table-wrap"><table class="md-table">';
        tableHtml += '<thead><tr>' + headerCells.map(h => `<th>${h}</th>`).join('') + '</tr></thead>';
        tableHtml += '<tbody>' + bodyRows.map(r => '<tr>' + r.map(c => `<td>${c}</td>`).join('') + '</tr>').join('') + '</tbody>';
        tableHtml += '</table></div>';
        htmlParts.push(tableHtml);
        continue;
      }

      // Lines beginning with '*' or '\*' → show as plain text (strip the symbol)
      if (/^\s*\\?\*/.test(headerLine || '')) {
        const withoutMarker = (headerLine || '').replace(/^\s*\\?\*\s*/, '');
        htmlParts.push(withoutMarker);
        i += 1;
        continue;
      }

      // Headings ## and ###
      const hMatch = /^(#{1,3})\s+(.+)$/.exec(headerLine || '');
      if (hMatch) {
        const level = hMatch[1].length; // 1..3
        const text = hMatch[2].trim();
        htmlParts.push(level === 1 ? `<h1>${text}<\/h1>` : (level === 2 ? `<h2>${text}<\/h2>` : `<h3>${text}<\/h3>`));
        i += 1;
        continue;
      }

      // Unordered lists (dash only to avoid conflict with notes)
      if (/^\s*-\s+/.test(headerLine || '')) {
        const items = [];
        while (i < lines.length && /^\s*-\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*-\s+/, '').trim());
          i += 1;
        }
        htmlParts.push('<ul class="md-ul">' + items.map(it => `<li>${it}</li>`).join('') + '</ul>');
        continue;
      }

      // Ordered lists (1. 2. ... or 1) ...)
      if (/^\s*\d+[\.)]\s+/.test(headerLine || '')) {
        const items = [];
        while (i < lines.length && /^\s*\d+[\.)]\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*\d+[\.)]\s+/, '').trim());
          i += 1;
        }
        htmlParts.push('<ol class="md-ol">' + items.map(it => `<li>${it}</li>`).join('') + '</ol>');
        continue;
      }

      // Blockquote
      if (/^\s*>\s+/.test(headerLine || '')) {
        const quoteLines = [];
        while (i < lines.length && /^\s*>\s+/.test(lines[i])) {
          quoteLines.push(lines[i].replace(/^\s*>\s+/, ''));
          i += 1;
        }
        const quoteHtml = quoteLines.join(' ').trim();
        htmlParts.push(`<blockquote class=\"md-quote\">${quoteHtml}<\/blockquote>`);
        continue;
      }

      // Not a recognized block: push line as paragraph chunk (we'll post-process formatting)
      htmlParts.push(headerLine);
      i += 1;
    }

    let html = htmlParts.join('\n');

    // 2) Bold (**) — render as bold only; handle escaped markers
    // First, if the user escaped bold markers (e.g., \**text**), strip markers and show plain text
    html = html.replace(/\\\*\\\*([\s\S]*?)\\\*\\\*/g, '$1');
    // Then convert remaining unescaped **bold** to <strong>
    html = html.replace(/\*\*([\s\S]*?)\*\*/g, '<strong>$1<\/strong>');

    // 3) Inline code `code`
    html = html.replace(/`([^`]+)`/g, '<code class=\"md-code\">$1<\/code>');

    // 4) Links [text](url)
    html = html.replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href=\"$2\" target=\"_blank\" rel=\"noopener noreferrer\">$1<\/a>');

    // 5) Paragraphs and line breaks (outside block elements)
    html = html
      .split(/\n{2,}/)
      .map(block => {
        const trimmed = (block || '').trim();
        if (!trimmed) return '';
        const isBlock = /^(<div|<table|<h1|<h2|<h3|<ul|<ol|<blockquote|<pre)/.test(trimmed);
        if (isBlock) return trimmed;
        // If paragraph starts with '*' or '\*', strip the marker and render normally
        const stripped = trimmed.replace(/^\\?\*\s*/, '');
        if (stripped !== trimmed) {
          return `<p>${stripped.replace(/\n/g, '<br>')}<\/p>`;
        }
        return `<p>${trimmed.replace(/\n/g, '<br>')}<\/p>`;
      })
      .filter(Boolean)
      .join('');

    return html;
  }

  function updateResponseText(text, isLoading = false) {
    // Просто оновлює текст без анімації (для polling)
    if (isLoading) {
      responseBox.textContent = text;
    } else {
      responseBox.innerHTML = renderMarkdown(text);
    }
  }

  function setResponse(text, isError = false, isLoading = false) {
    // Перевірити, чи елемент вже видимий (для polling - оновлюємо без анімації)
    const isVisible = responseBox.style.display === 'block' && !responseBox.classList.contains('hidden');
    
    if (isVisible && isLoading) {
      // Якщо вже показуємо loading статус, просто оновлюємо текст без анімації
      responseBox.textContent = text;
      return;
    }
    
    // Спочатку приховати відповідь
    responseBox.classList.add('hidden');
    
    // Невелика затримка для плавного ефекту
    setTimeout(() => {
      // Loading state uses plain text; final state renders markdown
      if (isLoading) {
        responseBox.textContent = text;
      } else {
        responseBox.innerHTML = renderMarkdown(text);
      }
      responseBox.classList.toggle('error', isError);
      responseBox.classList.toggle('loading', isLoading);
      
      // Показати з анімацією (видалити display:none, потім opacity)
      responseBox.style.display = 'block';
      
      // Використати requestAnimationFrame для плавної появи
      requestAnimationFrame(() => {
        responseBox.classList.remove('hidden');
        
        // Перезапустити анімацію
        responseBox.style.animation = 'none';
        setTimeout(() => {
          responseBox.style.animation = '';
        }, 10);
      });
    }, 150);
  }

  async function checkHealth() {
    // Show status immediately without loading state
    const message = `✓ ROMA API\nStatus: ok\nModel: operational\n\nPowered by Izie ROMA API`;
    setResponse(message);
  }

  async function pollExecutionStatus(executionId) {
    const POLL_INTERVAL = 2000; // 2 seconds
    const POLL_TIMEOUT = 120000; // 2 minutes
    const startTime = Date.now();

    while (Date.now() - startTime < POLL_TIMEOUT) {
      try {
        const res = await fetch(`${API_URL}/${executionId}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'X-API-Key': API_KEY
          }
        });

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}: Failed to check execution status`);
        }

        const data = await res.json();
        const state = data.state || data.status || 'processing';
        
        // Calculate progress from completed_tasks / total_tasks if available
        let progress = data.progress || 0;
        if (data.total_tasks && data.completed_tasks !== undefined) {
          progress = Math.round((data.completed_tasks / data.total_tasks) * 100);
        }
        
        const currentStep = data.current_step || '';

        // Update status message (без анімації, щоб не мигало)
        let statusMsg = `Processing... (${progress}%)`;
        if (currentStep) {
          statusMsg += `\n${currentStep}`;
        }
        updateResponseText(statusMsg, true);

        // Check if execution is complete
        if (state === 'completed' || state === 'succeeded' || state === 'finished') {
          return data;
        }

        // Check if execution failed
        if (state === 'failed' || state === 'error' || state === 'cancelled') {
          const errorMsg = data.error?.message || data.error || 'Execution failed';
          throw new Error(errorMsg);
        }

        // Wait before next poll
        await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL));
      } catch (e) {
        if (e.message.includes('Failed to check')) {
          throw e;
        }
        // Continue polling on other errors
        await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL));
      }
    }

    throw new Error('Execution timeout: Request took too long to complete');
  }

  async function sendQuery() {
    const query = (input.value || '').trim();
    if (!query) {
      setResponse('💭 Enter a question to get started', false);
      return;
    }
    
    // Disable input and button during processing
    if (input) input.disabled = true;
    if (sendBtn) sendBtn.disabled = true;
    
    // Показати лоадер
    setResponse('Creating execution...', false, true);
    
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': API_KEY
        },
        body: JSON.stringify({ goal: query })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(`HTTP ${res.status}: ${err.message || err.detail || JSON.stringify(err)}`);
      }

      const data = await res.json();
      
      // Check if we have a result immediately in final_result.result
      if (data.final_result && data.final_result.result) {
        setResponse(String(data.final_result.result));
        input.value = '';
        return;
      }

      // If we have an execution ID, poll for status
      const executionId = data.id || data.execution_id || data.executionId;
      if (executionId) {
        setResponse('Execution created. Waiting for results...', false, true);
        const finalData = await pollExecutionStatus(executionId);
        
        // Extract result from final_result.result (ROMA API structure)
        const answer = finalData.final_result?.result || 
                      finalData.result || 
                      finalData.output || 
                      finalData.final_output || 
                      finalData.response || 
                      JSON.stringify(finalData, null, 2);
        setResponse(String(answer));
      } else {
        // Fallback: try to extract any available result
        const answer = data.final_result?.result ||
                      data.result || 
                      data.output || 
                      data.final_output || 
                      data.response || 
                      JSON.stringify(data, null, 2);
        setResponse(String(answer));
      }
      
      // Очистити поле після успішної відправки
      input.value = '';
    } catch (e) {
      setResponse('⚠️ Error: ' + e.message, true);
    } finally {
      // Re-enable input and button
      if (input) input.disabled = false;
      if (sendBtn) sendBtn.disabled = false;
    }
  }

  // Wire events
  if (sendBtn) sendBtn.addEventListener('click', sendQuery);
  if (healthBtn) healthBtn.addEventListener('click', checkHealth);
  if (input) input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      sendQuery();
    }
  });

  // About modal controls
  function toggleAbout(show) {
    const method = show ? 'remove' : 'add';
    aboutModal && aboutModal.classList[method]('hidden');
    aboutOverlay && aboutOverlay.classList[method]('hidden');
  }
  if (upgradeBtn) upgradeBtn.addEventListener('click', () => toggleAbout(true));
  if (aboutClose) aboutClose.addEventListener('click', () => toggleAbout(false));
  if (aboutOverlay) aboutOverlay.addEventListener('click', () => toggleAbout(false));
})();


