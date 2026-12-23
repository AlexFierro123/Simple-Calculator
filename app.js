(() => {
  const { Calculator } = window.CalculatorEngine;
  const calc = new Calculator();

  const expressionEl = document.getElementById('expression');
  const resultEl = document.getElementById('result');
  const clearBtn = document.getElementById('clear-btn');
  const keypad = document.querySelector('.keypad');
  const operatorButtons = Array.from(document.querySelectorAll('[data-operator]'));
  const themeToggle = document.getElementById('theme-toggle');

  function applyInitialTheme() {
    const saved = localStorage.getItem('simple-calculator-theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = saved || (prefersDark ? 'dark' : 'light');
    document.documentElement.dataset.theme = theme;
    themeToggle.textContent = theme === 'dark' ? 'Light' : 'Dark';
  }

  themeToggle.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('simple-calculator-theme', next);
    themeToggle.textContent = next === 'dark' ? 'Light' : 'Dark';
  });

  function render() {
    const state = calc.getState();
    expressionEl.textContent = state.expression;
    resultEl.textContent = state.display;
    resultEl.classList.toggle('is-error', state.hasError);
    resultEl.classList.toggle('is-long', !state.hasError && state.display.length > 11);
    resultEl.scrollLeft = resultEl.scrollWidth;
    clearBtn.textContent = state.canClearEntry ? 'C' : 'AC';

    operatorButtons.forEach((btn) => {
      const isActive = btn.dataset.operator === state.activeOperator;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });
  }

  function handleAction(action) {
    switch (action) {
      case 'clear':
        if (calc.getState().canClearEntry) {
          calc.clearEntry();
        } else {
          calc.clearAll();
        }
        break;
      case 'open-paren':
        calc.inputOpenParen();
        break;
      case 'close-paren':
        calc.inputCloseParen();
        break;
      case 'sign':
        calc.toggleSign();
        break;
      case 'percent':
        calc.percent();
        break;
      case 'decimal':
        calc.inputDecimal();
        break;
      case 'backspace':
        calc.backspace();
        break;
      case 'equals':
        calc.evaluate();
        break;
    }
    render();
  }

  keypad.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;

    if (button.dataset.digit !== undefined) {
      calc.inputDigit(button.dataset.digit);
      render();
    } else if (button.dataset.operator) {
      calc.chooseOperator(button.dataset.operator);
      render();
    } else if (button.dataset.action) {
      handleAction(button.dataset.action);
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;

    const { key } = event;
    if (/^[0-9]$/.test(key)) {
      event.preventDefault();
      calc.inputDigit(key);
      render();
    } else if (key === '.') {
      event.preventDefault();
      calc.inputDecimal();
      render();
    } else if (key === '(') {
      event.preventDefault();
      calc.inputOpenParen();
      render();
    } else if (key === ')') {
      event.preventDefault();
      calc.inputCloseParen();
      render();
    } else if (['+', '-', '*', '/'].includes(key)) {
      event.preventDefault();
      calc.chooseOperator(key);
      render();
    } else if (key === 'Enter' || key === '=') {
      event.preventDefault();
      calc.evaluate();
      render();
    } else if (key === 'Backspace') {
      event.preventDefault();
      calc.backspace();
      render();
    } else if (key === 'Escape' || key === 'Delete') {
      event.preventDefault();
      calc.clearAll();
      render();
    } else if (key === '%') {
      event.preventDefault();
      calc.percent();
      render();
    }
  });

  applyInitialTheme();
  render();
})();
