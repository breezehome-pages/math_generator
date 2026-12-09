const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const context = vm.createContext({ document: { addEventListener() {} } });
for (const file of ['practice_page_common.js', 'bedmas.js']) {
    vm.runInContext(readFileSync(path.join(__dirname, file), 'utf8'), context, { filename: file });
}

const number = (numerator, denominator = 1, format = 'fraction') => context.bedmasNumber(numerator, denominator, format);
const solve = tokens => context.solveBedmas(tokens);

function assertResult(tokens, numerator, denominator = 1) {
    const problem = solve(tokens);
    assert.equal(problem.result.numerator, numerator);
    assert.equal(problem.result.denominator, denominator);
    return problem;
}

test('multiplication/division and addition/subtraction each proceed left to right', () => {
    assertResult([24, '/', 4, '*', 2], 12);
    assertResult([24, '/', 4, '/', 2], 3);
    assertResult([18, '-', 6, '+', 2], 14);
    assertResult([18, '-', 6, '-', 2], 10);
    assertResult([8, '+', 3, '*', 4], 20);
});

test('innermost brackets and powers are evaluated before outer operations', () => {
    const problem = assertResult([3, '*', '(', 2, '+', 4, ')', '^', 2], 108);
    assert.equal(problem.steps[0].tokens[2].numerator, 6);
    assert.equal(problem.steps[1].tokens[2].numerator, 36);
    assertResult([2, '*', '(', 3, '+', '(', 8, '-', 4, ')', ')'], 14);
    assertResult(['(', 2, '+', 3, ')', '*', '(', 4, '+', 5, ')'], 45);
    assertResult([2, '^', 3, '/', 4, '+', 5], 7);
});

test('decimal and fractional arithmetic retains exact rational answers', () => {
    assertResult([number(1, 10, 'decimal'), '+', number(2, 10, 'decimal')], 3, 10);
    assertResult([number(1, 2), '+', number(1, 3), '*', number(3, 4)], 3, 4);
    assertResult([number(1, 2), '/', number(1, 4), '*', number(1, 3)], 2, 3);
    assertResult(['(', number(1, 2), '+', number(1, 4), ')', '*', 2], 3, 2);
    assert.throws(() => solve([2, '/', 0]), /zero/);
});

test('equivalent whole, decimal, improper, and mixed-number answers are accepted', () => {
    const problem = { result: number(3, 2) };
    for (const answer of ['1.5', '1.50', '3/2', '6 / 4', '1 1/2', ' 1 2/4 ', '+1.5']) {
        assert.equal(context.gradeBedmasAnswer(problem, answer).status, 'correct', answer);
    }
    assert.equal(context.gradeBedmasAnswer({ result: number(1, 2) }, '.5').status, 'correct');
    assert.equal(context.gradeBedmasAnswer({ result: number(2) }, '2.').status, 'correct');
    assert.equal(context.gradeBedmasAnswer(problem, '1.4').status, 'incorrect');
    assert.equal(context.gradeBedmasAnswer(problem, ' ').status, 'unanswered');
    assert.equal(context.gradeBedmasAnswer({ result: number(1, 3) }, '0.333').status, 'incorrect');
});

test('invalid fractions, expressions, markup, and unsafe numeric inputs are rejected', () => {
    const problem = { result: number(2) };
    for (const answer of ['1/0', '1 1/0', 'NaN', 'Infinity', '2+0', '2**1', '1e0', '0x2', '<img src=x>', 'alert(1)', '9007199254740992', '1/-2', '1/2/3', '.']) {
        assert.equal(context.gradeBedmasAnswer(problem, answer).status, 'invalid', answer);
    }
});

function bracketProblem(tokens, numerator, denominator = 1) {
    return {
        topic: 'insert-brackets',
        tokens: tokens.map(token => typeof token === 'number' ? number(token) : token),
        result: number(numerator, denominator)
    };
}

test('bracket challenges accept different valid placements and familiar operation symbols', () => {
    const problem = bracketProblem([2, '+', 2, '*', 2, '+', 2], 10);
    for (const response of ['(2 + 2) * 2 + 2', '2 + 2 × (2 + 2)', '(2) + 2 x ((2 + 2))', '((2 + 2) * 2 + 2)']) {
        assert.equal(context.gradeBedmasAnswer(problem, response).status, 'correct', response);
    }
    assert.equal(context.gradeBedmasAnswer(problem, '(2 + 2) * (2 + 2)').status, 'incorrect');
    assert.equal(context.gradeBedmasAnswer(problem, ' ').status, 'unanswered');
    assert.equal(context.gradeBedmasAnswer(bracketProblem([8, '/', 2, '+', 4], 4, 3), '8 ÷ (2 + 4)').status, 'correct');
    assert.equal(context.gradeBedmasAnswer(bracketProblem([10, '-', 2, '+', 3], 5), '10 − (2 + 3)').status, 'correct');
});

test('bracket challenges reject changed numbers or operations and invalid or executable syntax', () => {
    const problem = bracketProblem([4, '+', 3, '*', 2], 14);
    for (const response of [
        '14', '(4 + 3) + 7', '(3 + 4) * 2', '(4 + 3) * 2 + 0', '(4 + 3)',
        '4 + 3 * 2', '((4 + 3) * 2', '(4 + 3)) * 2', '4 (+ 3) * 2',
        '(4 +) 3 * 2', '(4 + 3) 2', '(4 + 3) ** 2', '() 4 + 3 * 2',
        '(4 + 3) * 2 = 14', '(4 + 3) * 2; alert(1)', '<img src=x>',
        'eval("(4+3)*2")', '(4.0 + 3) * 2', '(4e0 + 3) * 2'
    ]) {
        assert.equal(context.gradeBedmasAnswer(problem, response).status, 'invalid', response);
    }
    assert.equal(context.gradeBedmasAnswer(problem, '('.repeat(61) + '4+3*2' + ')'.repeat(61)).status, 'invalid');
    assert.equal(context.gradeBedmasAnswer(bracketProblem([8, '/', 2, '-', 2], 2), '8 / (2 - 2)').status, 'invalid');
});

// This independent evaluator receives generated numeric tokens only, never student input.
function referenceValue(tokens) {
    const expression = tokens.map(token => {
        if (typeof token === 'number') return `(${token})`;
        if (typeof token === 'object') return `(${token.numerator}/${token.denominator})`;
        assert.ok(['+', '-', '*', '/', '^', '(', ')'].includes(token));
        return token === '^' ? '**' : token;
    }).join(' ');
    return vm.runInNewContext(expression, Object.create(null), { timeout: 1000 });
}

test('every generated variant and every worked step preserve the value of the question', () => {
    for (const topic of ['priority', 'brackets', 'exponents', 'decimals', 'fractions', 'context']) {
        for (let variant = 0; variant < 4; variant++) {
            for (let sample = 0; sample < 25; sample++) {
                const problem = context.makeBedmasProblem(topic, variant);
                const expected = referenceValue(problem.tokens);
                const actual = problem.result.numerator / problem.result.denominator;
                assert.ok(Number.isFinite(expected));
                assert.ok(actual >= 0);
                assert.ok(Math.abs(expected - actual) < 1e-9, `${topic}, variant ${variant}`);
                assert.ok(problem.steps.length >= 2);
                for (const step of problem.steps) {
                    assert.ok(Math.abs(referenceValue(step.tokens) - expected) < 1e-9, `${topic}: a worked step changed the value`);
                }
                assert.equal(problem.steps.at(-1).tokens.length, 1);
                assert.equal(context.gradeBedmasAnswer(problem, `${problem.result.numerator}/${problem.result.denominator}`).status, 'correct');
            }
        }
    }
});

test('every bracket challenge requires brackets and has a valid worked solution using the original tokens', () => {
    for (let variant = 0; variant < 4; variant++) {
        for (let sample = 0; sample < 25; sample++) {
            const problem = context.makeBedmasProblem('insert-brackets', variant);
            const expected = problem.result.numerator / problem.result.denominator;
            assert.notEqual(referenceValue(problem.tokens), expected, `variant ${variant} already equals its target`);
            assert.deepEqual(problem.solutionTokens.filter(token => token !== '(' && token !== ')'), problem.tokens);
            assert.equal(referenceValue(problem.solutionTokens), expected);
            const answer = problem.solutionTokens.map(token => typeof token === 'object' ? token.numerator : token).join(' ');
            assert.equal(context.gradeBedmasAnswer(problem, answer).status, 'correct', answer);
            for (const step of problem.steps) assert.equal(referenceValue(step.tokens), expected);
            assert.match(context.renderBedmasQuestion(problem), /make this equality true/);
            assert.match(context.renderSolution(problem), /One possible solution/);
        }
    }
});
