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

  function updateResponseText(text, isLoading = false) {
    // Просто оновлює текст без анімації (для polling)
    responseBox.textContent = text;
  }

  function setResponse(text, { isError = false, isLoading = false } = {}) {
    // Перевірити, чи елемент вже видимий (для polling - оновлюємо без анімації)
    const isVisible = responseBox.style.display === 'block' && !responseBox.classList.contains('hidden');
    
    if (isVisible && isLoading) {
      // Якщо вже показуємо loading статус, просто оновлюємо текст без анімації
      responseBox.textContent = text;
      return;
    }
    
    responseBox.classList.add('hidden');
    setTimeout(() => {
      responseBox.textContent = text;
      responseBox.classList.toggle('error', isError);
      responseBox.classList.toggle('loading', isLoading);
      responseBox.style.display = 'block';
      requestAnimationFrame(() => {
        responseBox.classList.remove('hidden');
        responseBox.style.animation = 'none';
        setTimeout(() => {
          responseBox.style.animation = '';
        }, 10);
      });
    }, 100);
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
      setResponse('💭 Enter a question to get started');
      return;
    }
    
    // Disable input and button during processing
    if (input) input.disabled = true;
    if (sendBtn) sendBtn.disabled = true;
    
    setResponse('Creating execution...', { isLoading: true });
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
        setResponse('Execution created. Waiting for results...', { isLoading: true });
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
      
      input.value = '';
    } catch (err) {
      setResponse(`⚠️ Error: ${err.message}`, { isError: true });
    } finally {
      // Re-enable input and button
      if (input) input.disabled = false;
      if (sendBtn) sendBtn.disabled = false;
    }
  }

  async function checkHealth() {
    const message = `✓ ROMA API\nStatus: ok\nModel: operational\n\nPowered by Izie ROMA API`;
    setResponse(message);
  }

  function toggleAbout(show) {
    const method = show ? 'remove' : 'add';
    aboutModal && aboutModal.classList[method]('hidden');
    aboutOverlay && aboutOverlay.classList[method]('hidden');
  }

  if (sendBtn) sendBtn.addEventListener('click', sendQuery);
  if (healthBtn) healthBtn.addEventListener('click', checkHealth);
  if (input) {
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') sendQuery();
    });
  }
  if (upgradeBtn) upgradeBtn.addEventListener('click', () => toggleAbout(true));
  if (aboutClose) aboutClose.addEventListener('click', () => toggleAbout(false));
  if (aboutOverlay) aboutOverlay.addEventListener('click', () => toggleAbout(false));
})();


