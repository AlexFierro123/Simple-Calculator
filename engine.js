(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CalculatorEngine = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_DIGITS = 15;

  const OPERATOR_SYMBOLS = {
    '+': '+',
    '-': '−',
    '*': '×',
    '/': '÷',
  };

  function isOperator(token) {
    return Object.prototype.hasOwnProperty.call(OPERATOR_SYMBOLS, token);
  }

  function isNumberToken(token) {
    return typeof token === 'string' && /^-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(token);
  }

  function formatResult(num) {
    if (!Number.isFinite(num)) {
      return 'Error';
    }
    if (Object.is(num, -0)) {
      return '0';
    }
    const rounded = Number(num.toPrecision(12));
    const str = String(rounded);
    if (str.length > MAX_DIGITS && !str.includes('e')) {
      return rounded.toExponential(6).replace(/\.?0+e/, 'e');
    }
    return str;
  }

  function formatNumber(value) {
    if (value === 'Error' || value === 'Cannot divide by 0') {
      return value;
    }
    if (value.includes('e') || value.includes('E')) {
      return value;
    }
    const isNegative = value.startsWith('-');
    const unsigned = isNegative ? value.slice(1) : value;
    const parts = unsigned.split('.');
    const intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    const prefix = isNegative ? '-' : '';
    return parts.length > 1 ? `${prefix}${intPart}.${parts[1]}` : `${prefix}${intPart}`;
  }

  function formatTokens(tokens) {
    if (!tokens.length) return '0';
    let out = '';
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      const prev = tokens[i - 1];
      if (isNumberToken(tok)) {
        out += formatNumber(tok);
      } else if (tok === '(' || tok === ')') {
        out += tok;
      } else if (isOperator(tok)) {
        const isUnary = tok === '-' && (i === 0 || prev === '(' || isOperator(prev));
        if (isUnary) {
          out += '−';
        } else {
          out += ` ${OPERATOR_SYMBOLS[tok]} `;
        }
      }
    }
    return out;
  }

  function evaluateTokens(tokens) {
    if (!tokens.length) return { value: 0 };

    // Clone and auto-close any open parentheses
    const list = tokens.slice();
    let balance = 0;
    for (const t of list) {
      if (t === '(') balance++;
      else if (t === ')') balance--;
    }
    if (balance < 0) return { error: 'Error' };
    while (balance > 0) {
      list.push(')');
      balance--;
    }

    let pos = 0;

    function peek() {
      return list[pos];
    }

    function consume() {
      return list[pos++];
    }

    function parseExpr() {
      let left = parseTerm();
      if (left.error) return left;

      while (peek() === '+' || peek() === '-') {
        const op = consume();
        const right = parseTerm();
        if (right.error) return right;
        left = { value: op === '+' ? left.value + right.value : left.value - right.value };
      }
      return left;
    }

    function parseTerm() {
      let left = parseUnary();
      if (left.error) return left;

      while (peek() === '*' || peek() === '/') {
        const op = consume();
        const right = parseUnary();
        if (right.error) return right;
        if (op === '/') {
          if (right.value === 0) {
            return { error: 'Cannot divide by 0' };
          }
          left = { value: left.value / right.value };
        } else {
          left = { value: left.value * right.value };
        }
      }
      return left;
    }

    function parseUnary() {
      if (peek() === '-') {
        consume();
        const operand = parseUnary();
        if (operand.error) return operand;
        return { value: -operand.value };
      }
      return parsePrimary();
    }

    function parsePrimary() {
      const tok = peek();
      if (tok === undefined) {
        return { error: 'Incomplete' };
      }
      if (tok === '(') {
        consume();
        if (peek() === ')') {
          return { error: 'Error' };
        }
        const inner = parseExpr();
        if (inner.error) return inner;
        if (peek() !== ')') {
          return { error: 'Error' };
        }
        consume();
        return inner;
      }
      if (isNumberToken(tok)) {
        consume();
        const num = parseFloat(tok);
        if (Number.isNaN(num)) return { error: 'Error' };
        return { value: num };
      }
      return { error: 'Error' };
    }

    const res = parseExpr();
    if (res.error) return res;
    if (pos !== list.length) return { error: 'Error' };
    if (!Number.isFinite(res.value)) return { error: 'Error' };
    return { value: res.value, closedTokens: list };
  }

  class Calculator {
    constructor() {
      this.clearAll();
    }

    clearAll() {
      this.tokens = [];
      this.justEvaluated = false;
      this.lastExpression = '';
      this.lastRepeatOp = null;
      this.lastRepeatOperand = null;
      this.error = null;
    }

    clearEntry() {
      if (this.error || this.justEvaluated || this.tokens.length === 0) {
        this.clearAll();
        return;
      }
      const last = this.tokens[this.tokens.length - 1];
      if (isNumberToken(last)) {
        this.tokens.pop();
      } else {
        this.clearAll();
      }
    }

    getOpenParenCount() {
      let count = 0;
      for (const tok of this.tokens) {
        if (tok === '(') count++;
        else if (tok === ')') count--;
      }
      return count;
    }

    inputDigit(digit) {
      if (!/^[0-9]$/.test(String(digit))) return;
      if (this.error || this.justEvaluated) {
        this.clearAll();
      }
      const last = this.tokens[this.tokens.length - 1];
      if (last === ')') {
        this.tokens.push('*', String(digit));
        return;
      }
      if (isNumberToken(last)) {
        const rawDigits = last.replace(/[^0-9]/g, '');
        if (rawDigits.length >= MAX_DIGITS) return;
        if (last === '0') {
          this.tokens[this.tokens.length - 1] = String(digit);
        } else if (last === '-0') {
          this.tokens[this.tokens.length - 1] = '-' + String(digit);
        } else {
          this.tokens[this.tokens.length - 1] = last + String(digit);
        }
        return;
      }
      this.tokens.push(String(digit));
    }

    inputDecimal() {
      if (this.error || this.justEvaluated) {
        this.clearAll();
      }
      const last = this.tokens[this.tokens.length - 1];
      if (last === ')') {
        this.tokens.push('*', '0.');
        return;
      }
      if (isNumberToken(last)) {
        if (!last.includes('.')) {
          this.tokens[this.tokens.length - 1] = last + '.';
        }
        return;
      }
      this.tokens.push('0.');
    }

    inputOpenParen() {
      if (this.error || this.justEvaluated) {
        this.clearAll();
      }
      const last = this.tokens[this.tokens.length - 1];
      if (this.tokens.length === 1 && last === '0') {
        this.tokens = ['('];
        return;
      }
      if (isNumberToken(last) || last === ')') {
        this.tokens.push('*', '(');
        return;
      }
      this.tokens.push('(');
    }

    inputCloseParen() {
      if (this.error || this.justEvaluated) return;
      if (this.getOpenParenCount() <= 0) return;
      const last = this.tokens[this.tokens.length - 1];
      if (isNumberToken(last) || last === ')') {
        this.tokens.push(')');
      }
    }

    chooseOperator(nextOperator) {
      if (!isOperator(nextOperator)) return;
      if (this.error) {
        this.clearAll();
      }
      if (this.justEvaluated) {
        this.justEvaluated = false;
        this.lastExpression = '';
      }

      if (this.tokens.length === 0) {
        this.tokens.push('0', nextOperator);
        return;
      }

      const last = this.tokens[this.tokens.length - 1];
      const prev = this.tokens[this.tokens.length - 2];

      if (last === '(') {
        if (nextOperator === '-') {
          this.tokens.push('-');
        }
        return;
      }

      if (isOperator(last)) {
        const isUnaryMinus = last === '-' && (this.tokens.length === 1 || prev === '(');
        if (isUnaryMinus) {
          return;
        }
        this.tokens[this.tokens.length - 1] = nextOperator;
        return;
      }

      this.tokens.push(nextOperator);
    }

    backspace() {
      if (this.error || this.justEvaluated) {
        this.clearAll();
        return;
      }
      if (this.tokens.length === 0) return;

      const last = this.tokens[this.tokens.length - 1];
      if (isNumberToken(last)) {
        if (last.length <= 1 || (last.length === 2 && last.startsWith('-'))) {
          this.tokens.pop();
        } else {
          this.tokens[this.tokens.length - 1] = last.slice(0, -1);
        }
      } else {
        this.tokens.pop();
      }
    }

    toggleSign() {
      if (this.error) return;
      if (this.justEvaluated) {
        this.justEvaluated = false;
        this.lastExpression = '';
      }
      if (this.tokens.length === 0) return;

      const last = this.tokens[this.tokens.length - 1];
      if (!isNumberToken(last) || last === '0') return;
      this.tokens[this.tokens.length - 1] = last.startsWith('-') ? last.slice(1) : '-' + last;
    }

    percent() {
      if (this.error) return;
      if (this.justEvaluated) {
        this.justEvaluated = false;
        this.lastExpression = '';
      }
      if (this.tokens.length === 0) return;

      const last = this.tokens[this.tokens.length - 1];
      if (!isNumberToken(last)) return;

      const val = parseFloat(last);
      if (Number.isNaN(val)) return;

      let result = val / 100;
      const opIdx = this.tokens.length - 2;
      if (opIdx >= 1 && (this.tokens[opIdx] === '+' || this.tokens[opIdx] === '-')) {
        // Find prefix at the same parenthesis level
        let depth = 0;
        let startIdx = 0;
        for (let i = opIdx - 1; i >= 0; i--) {
          if (this.tokens[i] === ')') depth++;
          else if (this.tokens[i] === '(') {
            if (depth === 0) {
              startIdx = i + 1;
              break;
            }
            depth--;
          }
        }
        const prefix = this.tokens.slice(startIdx, opIdx);
        const prefixEval = evaluateTokens(prefix);
        if (!prefixEval.error) {
          result = (prefixEval.value * val) / 100;
        }
      }

      this.tokens[this.tokens.length - 1] = formatResult(result);
    }

    evaluate() {
      if (this.error) return;

      if (this.justEvaluated && this.lastRepeatOp && this.lastRepeatOperand !== null) {
        const currentNum = this.tokens[0] || '0';
        const repeatTokens = [currentNum, this.lastRepeatOp, this.lastRepeatOperand];
        const res = evaluateTokens(repeatTokens);
        this.lastExpression = `${formatTokens(repeatTokens)} =`;
        if (res.error) {
          this.error = res.error;
          this.tokens = [];
          return;
        }
        this.tokens = [formatResult(res.value)];
        this.justEvaluated = true;
        return;
      }

      if (this.tokens.length === 0) return;

      const last = this.tokens[this.tokens.length - 1];
      if (isOperator(last) || last === '(') {
        return;
      }

      const res = evaluateTokens(this.tokens);
      if (res.error === 'Incomplete') return;

      const closed = res.closedTokens || this.tokens;
      this.lastExpression = `${formatTokens(closed)} =`;

      if (res.error) {
        this.error = res.error;
        this.tokens = [];
        this.lastRepeatOp = null;
        this.lastRepeatOperand = null;
        this.justEvaluated = true;
        return;
      }

      if (
        closed.length === 3 &&
        isNumberToken(closed[0]) &&
        isOperator(closed[1]) &&
        isNumberToken(closed[2])
      ) {
        this.lastRepeatOp = closed[1];
        this.lastRepeatOperand = closed[2];
      } else {
        this.lastRepeatOp = null;
        this.lastRepeatOperand = null;
      }

      this.tokens = [formatResult(res.value)];
      this.justEvaluated = true;
    }

    getLivePreview() {
      if (this.error || this.justEvaluated || this.tokens.length < 2) return '';
      const hasOpOrParen = this.tokens.some((t) => isOperator(t) || t === '(');
      if (!hasOpOrParen) return '';
      const last = this.tokens[this.tokens.length - 1];
      if (isOperator(last) || last === '(') return '';
      const res = evaluateTokens(this.tokens);
      if (res.error) return '';
      return `= ${formatNumber(formatResult(res.value))}`;
    }

    getState() {
      const last = this.tokens[this.tokens.length - 1];
      const activeOperator = !this.justEvaluated && isOperator(last) ? last : null;
      const canClearEntry = !this.error && !this.justEvaluated && isNumberToken(last);

      return {
        display: this.error ? this.error : formatTokens(this.tokens),
        expression: this.justEvaluated || this.error ? this.lastExpression : this.getLivePreview(),
        activeOperator,
        openParens: this.getOpenParenCount(),
        hasError: Boolean(this.error),
        canClearEntry,
      };
    }
  }

  return { Calculator, evaluateTokens, formatTokens, formatNumber, formatResult, OPERATOR_SYMBOLS };
});
