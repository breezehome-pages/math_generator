let currentProblems = [];

const topicNames = {
    priority: 'Operation order and equal priority',
    brackets: 'Brackets',
    exponents: 'Exponents',
    decimals: 'Decimals',
    fractions: 'Fractions',
    context: 'Word problems'
};

// Keep fractions exact throughout generation, solutions, and answer checking.
function bedmasNumber(numerator, denominator = 1, format = 'fraction') {
    if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator) || denominator <= 0) {
        throw new Error('Use a valid number and a positive denominator.');
    }
    const divisor = gcd(numerator, denominator);
    return { numerator: numerator / divisor, denominator: denominator / divisor, format };
}

function numberText(value) {
    if (value.denominator === 1) return String(value.numerator);
    if (value.format === 'decimal') {
        let denominator = value.denominator;
        while (denominator % 2 === 0) denominator /= 2;
        while (denominator % 5 === 0) denominator /= 5;
        if (denominator === 1) return String(value.numerator / value.denominator);
    }
    return `${value.numerator}/${value.denominator}`;
}

function renderNumber(value) {
    const text = numberText(value);
    if (!text.includes('/')) return text.replace('-', '−');
    return `<span class="fraction" role="img" aria-label="${value.numerator} over ${value.denominator}"><span class="fraction-top" aria-hidden="true">${value.numerator}</span><span class="fraction-bottom" aria-hidden="true">${value.denominator}</span></span>`;
}

function renderExpression(tokens) {
    const symbols = { '+': ' + ', '-': ' − ', '*': ' × ', '/': ' ÷ ', '(': '(', ')': ')' };
    const content = tokens.map((token, index) => {
        if (token === '^') return '';
        if (typeof token === 'string') return symbols[token];
        const number = renderNumber(token);
        return tokens[index - 1] === '^' ? `<sup>${number}</sup>` : number;
    }).join('');
    return `<span class="bedmas-expression">${content}</span>`;
}

function calculateBedmas(left, operator, right) {
    const a = left.numerator;
    const b = left.denominator;
    const c = right.numerator;
    const d = right.denominator;
    const format = left.format === 'decimal' || right.format === 'decimal' ? 'decimal' : 'fraction';
    switch (operator) {
        case '+': return bedmasNumber(a * d + c * b, b * d, format);
        case '-': return bedmasNumber(a * d - c * b, b * d, format);
        case '*': return bedmasNumber(a * c, b * d, format);
        case '/':
            if (c === 0) throw new Error('Cannot divide by zero.');
            return bedmasNumber(a * d * Math.sign(c), b * Math.abs(c), format);
        case '^':
            // Generated powers have one small, non-negative whole-number exponent.
            if (d !== 1 || c < 0 || c > 3) throw new Error('Unsupported exponent.');
            return bedmasNumber(a ** c, b ** c, format);
        default: throw new Error('Unknown operation.');
    }
}

function solveBedmas(expression) {
    const tokens = expression.map(token => typeof token === 'number' ? bedmasNumber(token) : token);
    const steps = [];
    while (tokens.length > 1) {
        const open = tokens.lastIndexOf('(');
        const end = open === -1 ? tokens.length : tokens.indexOf(')', open);
        if (end === -1) throw new Error('Unmatched brackets.');
        const start = open + 1;
        let index = -1;
        for (const operators of ['^', '*/', '+-']) {
            for (let position = start; position < end; position++) {
                if (typeof tokens[position] === 'string' && operators.includes(tokens[position])) {
                    index = position;
                    break;
                }
            }
            if (index !== -1) break;
        }
        if (index === -1) throw new Error('An expression needs an operation.');
        const operator = tokens[index];
        const left = tokens[index - 1];
        const right = tokens[index + 1];
        const result = calculateBedmas(left, operator, right);
        const actions = { '+': 'Add', '-': 'Subtract', '*': 'Multiply', '/': 'Divide', '^': 'Evaluate the exponent in' };
        const calculation = renderExpression([left, operator, right]);
        const explanationHtml = `<span class="step-instruction">${open === -1 ? '' : 'Inside the brackets: '}${actions[operator]} ${calculation}.</span>`;
        tokens.splice(index - 1, 3, result);
        // Remove a completed group before choosing the next operation outside it.
        for (let position = tokens.length - 3; position >= 0; position--) {
            if (tokens[position] === '(' && typeof tokens[position + 1] === 'object' && tokens[position + 2] === ')') {
                tokens.splice(position, 3, tokens[position + 1]);
            }
        }
        steps.push({ explanationHtml, tokens: tokens.slice(), expressionHtml: renderExpression(tokens) });
    }
    return { result: tokens[0], steps };
}

function renderSolution(problem) {
    return `${problem.preparation ? `<p>${problem.preparation}</p>` : ''}<ol class="solution-steps">${problem.steps.map(step => `<li>${step.explanationHtml}${step.expressionHtml}</li>`).join('')}</ol><p><strong>Answer: ${renderNumber(problem.result)}${problem.unit ? ` ${problem.unit}` : ''}</strong></p>`;
}

function makeBedmasProblem(topic, variant) {
    const a = randInt(2, 9);
    const b = randInt(2, 9);
    const c = randInt(2, 9);
    const d = randInt(2, 5);
    const decimal = tenths => bedmasNumber(tenths, 10, 'decimal');
    let expression;
    let prompt = '';
    let unit = '';
    let preparation = '';
    switch (topic) {
        case 'priority':
            expression = [
                [a, '+', b, '*', c],
                [a * b, '/', b, '*', c],
                [a + b, '-', a, '+', c],
                [a * b, '/', b, '+', c, '*', d]
            ][variant % 4];
            break;
        case 'brackets':
            expression = [
                [a, '*', '(', b, '+', c, ')'],
                [a, '*', '(', b, '+', '(', c + d, '-', d, ')', ')'],
                ['(', a, '+', b, ')', '*', '(', c, '+', d, ')'],
                [a, '+', '(', b * c, '-', b, ')', '/', b]
            ][variant % 4];
            break;
        case 'exponents':
            expression = [
                [a, '+', b, '^', 2, '*', c],
                ['(', a, '+', b, ')', '^', 2, '-', c],
                [b, '^', 3, '/', b, '+', a],
                [a, '*', '(', b, '^', 2, '-', b, ')']
            ][variant % 4];
            break;
        case 'decimals':
            expression = [
                [decimal(a), '+', decimal(b), '*', c],
                ['(', decimal(a), '+', decimal(b), ')', '/', 2],
                [decimal(a * b), '/', b, '*', decimal(c)],
                [decimal(a + b), '-', decimal(a), '+', decimal(c)]
            ][variant % 4];
            break;
        case 'fractions': {
            const denominators = [2, 3, 4, 5, 6, 8, 10, 12];
            const firstDenominator = denominators[randInt(0, denominators.length - 1)];
            const secondDenominator = denominators[randInt(0, denominators.length - 1)];
            const first = bedmasNumber(randInt(1, firstDenominator - 1), firstDenominator);
            const second = bedmasNumber(randInt(1, secondDenominator - 1), secondDenominator);
            expression = [
                [first, '+', second, '*', d],
                ['(', first, '+', second, ')', '/', d],
                [first, '/', d, '*', second],
                [d, '-', first, '+', second]
            ][variant % 4];
            break;
        }
        case 'context':
            switch (variant % 4) {
                case 0: {
                    const price = decimal(b);
                    prompt = `A club buys ${a} kits. Each kit contains a $${d} notebook and a $${(b / 10).toFixed(2)} pencil. One $${c} delivery fee covers the whole order. What is the total cost in dollars?`;
                    expression = [a, '*', '(', d, '+', price, ')', '+', c];
                    unit = 'dollars';
                    break;
                }
                case 1: {
                    const percent = [10, 20, 25, 50][randInt(0, 3)];
                    const price = a * 10;
                    prompt = `A $${price} backpack is discounted by ${percent}%. Delivery costs $${d} after the discount. What is the total cost in dollars?`;
                    preparation = `${percent}% = ${percent / 100}. Calculate the discount on the backpack price, then add delivery.`;
                    expression = [price, '-', '(', bedmasNumber(percent, 100, 'decimal'), '*', price, ')', '+', d];
                    unit = 'dollars';
                    break;
                }
                case 2: {
                    const hours = randInt(1, 3);
                    prompt = `A cyclist travels at ${a * 2} kilometres per hour for 1/2 hour in the morning and ${hours}/4 hour in the afternoon. At this rate, how many kilometres does the cyclist travel altogether?`;
                    expression = [a * 2, '*', '(', bedmasNumber(1, 2), '+', bedmasNumber(hours, 4), ')'];
                    unit = 'kilometres';
                    break;
                }
                default:
                    prompt = `A class has ${a} bottles holding 1.5 litres of juice each. After 0.5 litre is poured out, the remaining juice is shared equally among ${d} jugs. How many litres go in each jug?`;
                    expression = ['(', a, '*', decimal(15), '-', decimal(5), ')', '/', d];
                    unit = 'litres';
            }
            break;
        default: throw new Error('Unknown skill.');
    }
    const tokens = expression.map(token => typeof token === 'number' ? bedmasNumber(token) : token);
    return { topic, tokens, prompt, unit, preparation, ...solveBedmas(tokens) };
}

function parseBedmasAnswer(text) {
    // Accept numeric answers only. Never execute an expression supplied by a student.
    const source = text.trim().replace(/−/g, '-');
    if (source.length > 40) throw new Error('Answer is too long.');
    let match = source.match(/^([+-]?)(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
    if (match) {
        const numerator = Number(match[2]) * Number(match[4]) + Number(match[3]);
        return bedmasNumber(match[1] === '-' ? -numerator : numerator, Number(match[4]));
    }
    match = source.match(/^([+-]?\d+)\s*\/\s*(\d+)$/);
    if (match) return bedmasNumber(Number(match[1]), Number(match[2]));
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(source)) throw new Error('Enter a numeric answer.');
    const places = source.includes('.') ? source.split('.')[1].length : 0;
    return bedmasNumber(Number(source.replace('.', '')), 10 ** places);
}

function gradeBedmasAnswer(problem, response) {
    if (response.trim() === '') return { status: 'unanswered', message: 'Enter an answer, then submit again.' };
    let answer;
    try {
        answer = parseBedmasAnswer(response);
    } catch {
        return { status: 'invalid', message: 'Use a whole number, an exact decimal, or a fraction such as 3/4 or 1 1/2. Use a positive denominator.' };
    }
    const correct = answer.numerator === problem.result.numerator && answer.denominator === problem.result.denominator;
    return { status: correct ? 'correct' : 'incorrect', message: correct ? 'Correct.' : 'Needs correction. Follow the worked steps, then try again.' };
}

function generateProblems() {
    if (!document.getElementById('bedmas-practice-form').reportValidity()) return;
    const topic = document.getElementById('question-type').value;
    const count = Number(document.getElementById('num-questions').value);
    const topics = topic === 'mixed' ? Object.keys(topicNames) : [topic];
    // Cycle variants independently so mixed practice reaches every skill and operation order.
    currentProblems = shuffle(Array.from({ length: count }, (_, index) => makeBedmasProblem(topics[index % topics.length], Math.floor(index / topics.length))));
    renderBedmasProblems();
    document.getElementById('worksheet-status').textContent = `Generated ${count} ${count === 1 ? 'question' : 'questions'}.`;
}

function renderBedmasProblems() {
    const interactive = document.getElementById('practice-mode').value === 'interactive';
    currentProblems.forEach((problem, index) => {
        const prompt = problem.prompt || `Evaluate ${renderExpression(problem.tokens)}`;
        const response = interactive
            ? `<div class="student-answer no-print"><label for="answer-${index}">Answer${problem.unit ? ` in ${problem.unit}` : ''}</label><input type="text" id="answer-${index}" maxlength="40" autocomplete="off" spellcheck="false" aria-describedby="answer-hint feedback-${index}" required><div id="feedback-${index}" class="answer-feedback" aria-live="polite"></div></div><div class="answer-space print-only"></div>`
            : '<div class="answer-space"></div>';
        problem.questionHtml = `<div class="topic-label">${topicNames[problem.topic]}</div>${prompt}${response}`;
    });
    renderProblemGrid(currentProblems);
    document.getElementById('answer-actions').hidden = !interactive;
    document.getElementById('answer-summary').hidden = !interactive;
    document.getElementById('answer-summary').textContent = '';
    document.getElementById('answer-key-btn').hidden = interactive;
}

function submitBedmasAnswers(event) {
    event.preventDefault();
    if (document.getElementById('practice-mode').value !== 'interactive') return;
    let correct = 0;
    let unanswered = 0;
    currentProblems.forEach((problem, index) => {
        const result = gradeBedmasAnswer(problem, document.getElementById(`answer-${index}`).value);
        const feedback = document.getElementById(`feedback-${index}`);
        feedback.className = `answer-feedback ${result.status}`;
        feedback.textContent = result.message;
        if (result.status === 'correct') correct++;
        if (result.status === 'unanswered') unanswered++;
        if (result.status === 'correct' || result.status === 'incorrect') {
            const correction = document.createElement('div');
            correction.className = 'worked-correction';
            correction.innerHTML = `${problem.prompt ? renderExpression(problem.tokens) : ''}${renderSolution(problem)}`;
            feedback.appendChild(correction);
        }
    });
    document.getElementById('answer-summary').textContent = `${correct} of ${currentProblems.length} correct. ${unanswered} unanswered. Revise your answers and submit again to update the corrections.`;
}

function openAnswerKey() {
    if (currentProblems.length === 0) return;
    const body = currentProblems.map((problem, index) => `<section class="answer-item"><p><strong>${index + 1}. ${topicNames[problem.topic]}</strong></p>${problem.prompt ? `<p>${problem.prompt}</p>` : ''}${renderExpression(problem.tokens)}<div class="answer-step">${renderSolution(problem)}</div></section>`).join('');
    document.getElementById('answer-key-content').innerHTML = body;
    document.getElementById('answer-key-dialog').showModal();
}

document.addEventListener('DOMContentLoaded', () => {
    const examples = {
        'priority-example': [24, '/', 4, '*', 2],
        'subtraction-example': [18, '-', 6, '+', 2],
        'brackets-example': [3, '*', '(', 2, '+', 4, ')', '^', 2],
        'decimals-example': [bedmasNumber(15, 10, 'decimal'), '+', bedmasNumber(6, 10, 'decimal'), '*', 3],
        'fractions-example': ['(', bedmasNumber(1, 2), '+', bedmasNumber(1, 4), ')', '*', 2]
    };
    Object.entries(examples).forEach(([id, tokens]) => {
        const normalized = tokens.map(token => typeof token === 'number' ? bedmasNumber(token) : token);
        const problem = solveBedmas(normalized);
        document.getElementById(id).innerHTML = `${renderExpression(normalized)}${renderSolution(problem)}`;
    });
    document.getElementById('bedmas-practice-form').addEventListener('submit', event => {
        event.preventDefault();
        generateProblems();
    });
    document.getElementById('practice-mode').addEventListener('change', renderBedmasProblems);
    document.getElementById('bedmas-answer-form').addEventListener('submit', submitBedmasAnswers);
    document.getElementById('bedmas-answer-form').addEventListener('input', event => {
        if (!event.target.id.startsWith('answer-')) return;
        document.getElementById(event.target.id.replace('answer-', 'feedback-')).replaceChildren();
        document.getElementById('answer-summary').textContent = 'Answers changed. Submit answers to check your work.';
    });
    document.getElementById('answer-key-btn').addEventListener('click', openAnswerKey);
    document.getElementById('close-key-btn').addEventListener('click', () => document.getElementById('answer-key-dialog').close());
    document.getElementById('print-key-btn').addEventListener('click', () => window.print());
    document.getElementById('print-btn').addEventListener('click', () => window.print());
    generateProblems();
});
