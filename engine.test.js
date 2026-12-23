const test = require('node:test');
const assert = require('node:assert/strict');
const { Calculator } = require('./engine.js');

function type(calc, sequence) {
  for (const token of sequence) {
    if (/^[0-9]$/.test(token)) calc.inputDigit(token);
    else if (token === '.') calc.inputDecimal();
    else if (token === '(') calc.inputOpenParen();
    else if (token === ')') calc.inputCloseParen();
    else if (['+', '-', '*', '/'].includes(token)) calc.chooseOperator(token);
    else if (token === '=') calc.evaluate();
    else if (token === 'AC') calc.clearAll();
    else if (token === 'C') calc.clearEntry();
    else if (token === 'BS') calc.backspace();
    else if (token === '±') calc.toggleSign();
    else if (token === '%') calc.percent();
  }
  return calc.getState();
}

test('basic addition and floating-point precision', () => {
  const calc = new Calculator();
  assert.equal(type(calc, ['0', '.', '1', '+', '0', '.', '2', '=']).display, '0.3');
});

test('order of operations and brackets', () => {
  const calc = new Calculator();
  assert.equal(type(calc, ['1', '2', '+', '8', '*', '3', '=']).display, '36');

  calc.clearAll();
  assert.equal(type(calc, ['(', '1', '2', '+', '8', ')', '*', '3', '=']).display, '60');
});

test('nested brackets and auto-closing on equals', () => {
  const calc = new Calculator();
  assert.equal(type(calc, ['2', '*', '(', '3', '+', '(', '4', '*', '5', ')', ')', '=']).display, '46');

  calc.clearAll();
  assert.equal(type(calc, ['(', '2', '+', '3', '=']).display, '5');
});

test('implicit multiplication with brackets', () => {
  const calc = new Calculator();
  assert.equal(type(calc, ['2', '(', '3', '+', '4', ')', '=']).display, '14');

  calc.clearAll();
  assert.equal(type(calc, ['(', '2', '+', '3', ')', '(', '4', '+', '5', ')', '=']).display, '45');

  calc.clearAll();
  assert.equal(type(calc, ['(', '2', '+', '3', ')', '4', '=']).display, '20');
});

test('unary minus inside brackets', () => {
  const calc = new Calculator();
  assert.equal(type(calc, ['(', '-', '5', ')', '+', '3', '=']).display, '-2');

  calc.clearAll();
  assert.equal(type(calc, ['2', '*', '(', '-', '3', ')', '=']).display, '-6');
});

test('repeated equals repeats last simple binary operation', () => {
  const calc = new Calculator();
  type(calc, ['5', '+', '3', '=']);
  assert.equal(calc.getState().display, '8');
  calc.evaluate();
  assert.equal(calc.getState().display, '11');
  calc.evaluate();
  assert.equal(calc.getState().display, '14');
});

test('switching operator before second operand', () => {
  const calc = new Calculator();
  assert.equal(type(calc, ['9', '+', '-', '4', '=']).display, '5');
});

test('division by zero in brackets displays error and recovers on digit input', () => {
  const calc = new Calculator();
  const errState = type(calc, ['8', '/', '(', '4', '-', '4', ')', '=']);
  assert.equal(errState.hasError, true);
  assert.equal(errState.display, 'Cannot divide by 0');

  const recovered = type(calc, ['4', '+', '2', '=']);
  assert.equal(recovered.hasError, false);
  assert.equal(recovered.display, '6');
});

test('percent, sign toggle, backspace, and clear entry', () => {
  const calc = new Calculator();
  assert.equal(type(calc, ['2', '0', '0', '+', '1', '0', '%', '=']).display, '220');

  calc.clearAll();
  assert.equal(type(calc, ['4', '5', '±', 'BS']).display, '-4');

  calc.clearAll();
  assert.equal(type(calc, ['1', '0', '+', '9', '9', 'C', '5', '=']).display, '15');

  calc.clearAll();
  assert.equal(type(calc, ['(', '2', '+', '3', ')', 'BS', 'BS']).display, '(2 + ');
});

test('invalid closing brackets are ignored', () => {
  const calc = new Calculator();
  assert.equal(type(calc, [')', '(', ')', '5', '=',]).display, '5');
});
