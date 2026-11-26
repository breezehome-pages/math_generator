let currentProblems = [];

const topicNames = {
    translate: 'Words and models',
    evaluate: 'Evaluate an expression',
    equation: 'Solve and check',
    inequality: 'Solve and graph'
};

function renderAlgebraModel(groups, units) {
    const boxes = '<span class="variable-box">n</span>'.repeat(groups);
    const dots = '<span class="unit-dot"></span>'.repeat(units);
    return `<div class="algebra-model" role="img" aria-label="${groups} boxes representing n each and ${units} dots representing 1 each.">${boxes || '<span>0 boxes</span>'}<span aria-hidden="true">+</span>${dots || '<span>0 units</span>'}</div>`;
}

function renderAlgebraNumberLine(solutions = null) {
    // A finite whole-number domain keeps every plotted solution explicit.
    const marks = Array.from({ length: 11 }, (_, value) => {
        const x = 20 + value * 30;
        const selected = solutions !== null && solutions.includes(value);
        const point = solutions === null ? '' : `<circle cx="${x}" cy="24" r="6" fill="${selected ? '#9f1239' : 'white'}" stroke="#475569" stroke-width="1.5"/>`;
        return `<line x1="${x}" y1="19" x2="${x}" y2="29" stroke="#475569"/>
            ${point}<text x="${x}" y="48">${value}</text>`;
    }).join('');
    const label = solutions === null
        ? 'Blank number line from 0 to 10 for graphing whole-number solutions.'
        : `Whole-number solutions from 0 to 10. Filled dots at ${solutions.join(', ')}.`;
    return `<svg class="algebra-number-line" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 58" role="img" aria-label="${label}">
        <line x1="12" y1="24" x2="328" y2="24" stroke="#475569" stroke-width="2"/>
        <g text-anchor="middle" font-family="sans-serif" font-size="14" fill="#1f2937">${marks}</g>
    </svg>`;
}

function makeTranslationProblem(variant) {
    const amount = randInt(2, 9);
    let promptHtml;
    let solutionHtml;
    let answer;
    let interactivePromptHtml;
    switch (variant % 4) {
        case 0:
            promptHtml = `Write an expression for “${amount} more than n”.`;
            solutionHtml = `<strong>n + ${amount}</strong>. Start with n and add ${amount}.`;
            answer = { kind: 'expression', coefficient: 1, constant: amount };
            break;
        case 1:
            promptHtml = `Write an expression for “${amount} fewer than n”.`;
            solutionHtml = `<strong>n − ${amount}</strong>. Start with n and subtract ${amount}.`;
            answer = { kind: 'expression', coefficient: 1, constant: -amount };
            break;
        case 2: {
            const groups = randInt(2, 4);
            const units = randInt(1, 4);
            promptHtml = `Each box represents n and each dot represents 1. Write an expression for this model.${renderAlgebraModel(groups, units)}`;
            solutionHtml = `<strong>${groups} × n + ${units}</strong>. There are ${groups} equal groups of n and ${units} extra units.`;
            answer = { kind: 'expression', coefficient: groups, constant: units };
            break;
        }
        default:
            promptHtml = `Describe <strong>n + ${amount}</strong> in words and draw a model. Label each unknown box n and each unit dot 1.`;
            solutionHtml = `<strong>${amount} more than n</strong>. Equivalent wording is correct.${renderAlgebraModel(1, amount)}`;
            interactivePromptHtml = `Build a model for <strong>n + ${amount}</strong>. Each box represents n and each dot represents 1.`;
            answer = { kind: 'model', groups: 1, units: amount };
    }
    return { topic: 'translate', promptHtml, solutionHtml, answer, interactivePromptHtml };
}

function makeWholeNumberExpression(operation) {
    // Keep operands, substituted values, and results within the Grade 5 range of 0–100.
    let value;
    let operand;
    let result;
    let expression;
    let substitution;
    let inverse;
    switch (operation) {
        case 'addition':
            value = randInt(0, 80);
            operand = randInt(1, 100 - value);
            result = value + operand;
            expression = `n + ${operand}`;
            substitution = `${value} + ${operand}`;
            inverse = `${result} − ${operand}`;
            break;
        case 'subtraction':
            operand = randInt(1, 50);
            value = randInt(operand, 100);
            result = value - operand;
            expression = `n − ${operand}`;
            substitution = `${value} − ${operand}`;
            inverse = `${result} + ${operand}`;
            break;
        case 'multiplication':
            operand = randInt(2, 10);
            value = randInt(0, Math.floor(100 / operand));
            result = operand * value;
            expression = `${operand} × n`;
            substitution = `${operand} × ${value}`;
            inverse = `${result} ÷ ${operand}`;
            break;
        case 'division':
            operand = randInt(2, 10);
            result = randInt(0, Math.floor(100 / operand));
            value = operand * result;
            expression = `n ÷ ${operand}`;
            substitution = `${value} ÷ ${operand}`;
            inverse = `${result} × ${operand}`;
            break;
    }
    return { operation, value, operand, result, expression, substitution, inverse };
}

function makeEvaluationProblem(variant) {
    const operations = ['addition', 'subtraction', 'multiplication', 'division'];
    const data = makeWholeNumberExpression(operations[variant % operations.length]);
    return {
        ...data,
        topic: 'evaluate',
        answer: { kind: 'number', value: data.result, label: 'Value of the expression' },
        promptHtml: `Evaluate <strong>${data.expression}</strong> when <strong>n = ${data.value}</strong>.`,
        solutionHtml: `Replace n with ${data.value}.<br>${data.expression} = ${data.substitution} = <strong>${data.result}</strong>.`
    };
}

function makeEquationProblem(variant) {
    const operations = ['addition', 'subtraction', 'multiplication', 'division'];
    const data = makeWholeNumberExpression(operations[variant % operations.length]);
    const contexts = {
        addition: `A box held n pencils. Adding ${data.operand} pencils brings the total to ${data.result}. How many pencils were in the box at first?`,
        subtraction: `There were n books on a shelf. After ${data.operand} were borrowed, ${data.result} remained. How many were there at first?`,
        multiplication: `${data.operand} equal packets hold ${data.result} seeds altogether. Each packet holds n seeds. How many seeds are in each packet?`,
        division: `A teacher shares n counters equally among ${data.operand} children. Each child gets ${data.result} counters. How many counters were shared?`
    };
    const equation = `${data.expression} = ${data.result}`;
    const promptHtml = variant % 3 !== 1
        ? `Solve <strong>${equation}</strong>. Check your solution.`
        : `${contexts[data.operation]} Write an equation, solve, and check.`;
    return {
        ...data,
        topic: 'equation',
        answer: { kind: 'number', value: data.value, label: 'Value of n' },
        interactivePromptHtml: variant % 3 !== 1
            ? `Find n in <strong>${equation}</strong>.`
            : `${contexts[data.operation]} Enter the value of n.`,
        promptHtml,
        solutionHtml: `${equation}<br>Use the inverse operation on both sides.<br><strong>n = ${data.inverse} = ${data.value}</strong>.<br>Check by substitution. ${data.substitution} = ${data.result}. Both sides are equal.`
    };
}

function satisfiesInequality(left, symbol, right) {
    switch (symbol) {
        case '<': return left < right;
        case '≤': return left <= right;
        case '>': return left > right;
        case '≥': return left >= right;
    }
}

function makeInequalityProblem(variant) {
    const symbol = ['<', '≤', '>', '≥'][variant % 4];
    const boundary = randInt(2, 8);
    const addition = Math.floor(variant / 4) % 2 === 0;
    const operand = addition ? randInt(1, 40) : randInt(2, 5);
    const expression = addition ? `n + ${operand}` : `${operand} × n`;
    const evaluate = value => addition ? value + operand : operand * value;
    const right = evaluate(boundary);
    const solutions = Array.from({ length: 11 }, (_, value) => value).filter(value => satisfiesInequality(evaluate(value), symbol, right));
    const included = solutions[0];
    const excluded = Array.from({ length: 11 }, (_, value) => value).find(value => !solutions.includes(value));
    const inverse = addition ? `Subtract ${operand} from both sides` : `Divide both sides by ${operand}`;
    return {
        topic: 'inequality', boundary, operand, addition, symbol, right, solutions,
        answer: { kind: 'set', values: solutions },
        interactivePromptHtml: `For whole numbers n from 0 to 10, solve <strong>${expression} ${symbol} ${right}</strong>. Select every value that makes the inequality true.`,
        promptHtml: `For whole numbers n from 0 to 10, solve <strong>${expression} ${symbol} ${right}</strong>. Check a value and graph all solutions.`,
        workHtml: renderAlgebraNumberLine(),
        solutionHtml: `${inverse} to get <strong>n ${symbol} ${boundary}</strong>.<br>In the given range, the solutions are <strong>${solutions.join(', ')}</strong>.<br>Check n = ${included}. ${evaluate(included)} ${symbol} ${right} is true. With n = ${excluded}, ${evaluate(excluded)} ${symbol} ${right} is false.${renderAlgebraNumberLine(solutions)}Filled dots show the whole-number solutions.`
    };
}

function generateProblems() {
    if (!document.getElementById('algebra-practice-form').reportValidity()) return;
    const topic = document.getElementById('question-type').value;
    const count = Number(document.getElementById('num-questions').value);
    const topics = topic === 'mixed' ? Object.keys(topicNames) : [topic];
    const builders = {
        translate: makeTranslationProblem,
        evaluate: makeEvaluationProblem,
        equation: makeEquationProblem,
        inequality: makeInequalityProblem
    };
    // Cycle each skill independently so mixed practice includes every skill and operation.
    const problems = Array.from({ length: count }, (_, index) => {
        const type = topics[index % topics.length];
        const problem = builders[type](Math.floor(index / topics.length));
        return problem;
    });
    currentProblems = shuffle(problems);
    renderAlgebraProblems();
    document.getElementById('worksheet-status').textContent = `Generated ${count} ${count === 1 ? 'question' : 'questions'}.`;
}

function renderStudentAnswer(problem, index) {
    const id = `answer-${index}`;
    const describedBy = `feedback-${index}`;
    let controls;
    switch (problem.answer.kind) {
        case 'number':
            controls = `<label for="${id}">${problem.answer.label}</label>
                <input type="number" id="${id}" min="0" max="100" step="1" aria-describedby="${describedBy}" required>`;
            break;
        case 'expression':
            controls = `<label for="${id}">Your expression</label>
                <input type="text" id="${id}" maxlength="80" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="hint-${index} ${describedBy}" required>
                <small class="answer-hint" id="hint-${index}">Use n, whole numbers, +, −, × or *, and brackets. You can write 3n for 3 × n.</small>`;
            break;
        case 'model':
            controls = `<div class="model-inputs">
                <div><label for="${id}-groups">Number of n boxes</label><input type="number" id="${id}-groups" min="0" max="10" step="1" aria-describedby="${describedBy}" required></div>
                <div><label for="${id}-units">Number of unit dots</label><input type="number" id="${id}-units" min="0" max="10" step="1" aria-describedby="${describedBy}" required></div>
                </div><div id="preview-${index}"></div>`;
            break;
        case 'set':
            controls = `<div id="preview-${index}">${renderAlgebraNumberLine([])}</div>
                <fieldset class="solution-choices" aria-describedby="${describedBy}"><legend>Select all solutions</legend><div class="solution-values">
                ${Array.from({ length: 11 }, (_, value) => `<label><input type="checkbox" name="${id}" value="${value}">${value}</label>`).join('')}
                </div></fieldset>`;
            break;
    }
    return `<div class="student-answer no-print" data-question-index="${index}">${controls}
        <div id="${describedBy}" class="answer-feedback"></div></div><div class="answer-space print-only"></div>`;
}

function renderAlgebraProblems() {
    const interactive = document.getElementById('practice-mode').value === 'interactive';
    currentProblems.forEach((problem, index) => {
        const prompt = interactive ? problem.interactivePromptHtml || problem.promptHtml : problem.promptHtml;
        const response = interactive ? renderStudentAnswer(problem, index) : `${problem.workHtml || ''}<div class="answer-space"></div>`;
        problem.questionHtml = `<div class="topic-label">${topicNames[problem.topic]}</div>${prompt}${response}`;
    });
    renderProblemGrid(currentProblems);
    document.getElementById('answer-actions').hidden = !interactive;
    document.getElementById('answer-summary').hidden = !interactive;
    document.getElementById('answer-summary').textContent = '';
    document.getElementById('answer-key-btn').hidden = interactive;
    document.getElementById('print-btn').hidden = interactive;
    document.getElementById('practice-instructions').textContent = interactive
        ? 'Enter your answers, then submit for corrections. Select inequality solutions to plot them on the number line. You can revise your answers and submit again.'
        : 'Use whole numbers. Show your thinking, check equations, and graph inequality solutions on the number lines provided.';
}

function parseAlgebraExpression(text) {
    // Parse linear expressions as coefficient × n + constant. Never execute student input.
    const source = text.toLowerCase().replace(/[−–]/g, '-').replace(/[×·]/g, '*').replace(/\s+/g, '');
    if (!source || source.length > 80 || /[^0-9n+*()\-]/.test(source)) throw new Error('Invalid expression');
    const tokens = source.match(/\d+|n|[+*()\-]/g);
    let position = 0;

    function checked(coefficient, constant) {
        if (!Number.isSafeInteger(coefficient) || !Number.isSafeInteger(constant)) throw new Error('Expression is too large');
        return { coefficient, constant };
    }

    function term() {
        const token = tokens[position++];
        if (token === '+' || token === '-') {
            const value = term();
            const sign = token === '-' ? -1 : 1;
            return checked(sign * value.coefficient, sign * value.constant);
        }
        if (token === '(') {
            const value = sum();
            if (tokens[position++] !== ')') throw new Error('Missing bracket');
            return value;
        }
        if (token === 'n') return checked(1, 0);
        if (token !== undefined && /^\d+$/.test(token)) return checked(0, Number(token));
        throw new Error('Expected a number or n');
    }

    function product() {
        let left = term();
        while (tokens[position] === '*' || tokens[position] === 'n' || tokens[position] === '(') {
            if (tokens[position] === '*') position++;
            const right = term();
            if (left.coefficient !== 0 && right.coefficient !== 0) throw new Error('Use a linear expression');
            left = checked(left.coefficient * right.constant + right.coefficient * left.constant, left.constant * right.constant);
        }
        return left;
    }

    function sum() {
        let left = product();
        while (tokens[position] === '+' || tokens[position] === '-') {
            const sign = tokens[position++] === '-' ? -1 : 1;
            const right = product();
            left = checked(left.coefficient + sign * right.coefficient, left.constant + sign * right.constant);
        }
        return left;
    }

    const value = sum();
    if (position !== tokens.length) throw new Error('Unexpected symbol');
    return value;
}

function wholeNumberResponse(text, maximum) {
    if (text.trim() === '') return null;
    const value = Number(text);
    return Number.isInteger(value) && value >= 0 && value <= maximum ? value : null;
}

function readStudentAnswer(problem, index) {
    const id = `answer-${index}`;
    if (problem.answer.kind === 'set') {
        return Array.from(document.querySelectorAll(`input[name="${id}"]:checked`), input => Number(input.value));
    }
    if (problem.answer.kind === 'model') {
        return { groups: document.getElementById(`${id}-groups`).value, units: document.getElementById(`${id}-units`).value };
    }
    return document.getElementById(id).value;
}

function gradeAlgebraAnswer(problem, response) {
    const expected = problem.answer;
    let correct;
    if (expected.kind === 'set') {
        if (response.length === 0) return { status: 'unanswered', message: 'Select the values you think are solutions.' };
        correct = response.length === expected.values.length && expected.values.every(value => response.includes(value));
    } else if (expected.kind === 'model') {
        if (response.groups.trim() === '' || response.units.trim() === '') return { status: 'unanswered', message: 'Enter both the number of n boxes and the number of unit dots.' };
        const groups = wholeNumberResponse(response.groups, 10);
        const units = wholeNumberResponse(response.units, 10);
        if (groups === null || units === null) return { status: 'invalid', message: 'Use whole numbers from 0 to 10 for both parts of the model.' };
        correct = groups === expected.groups && units === expected.units;
    } else {
        if (response.trim() === '') return { status: 'unanswered', message: 'Enter an answer, then submit again.' };
        if (expected.kind === 'expression') {
            try {
                const expression = parseAlgebraExpression(response);
                correct = expression.coefficient === expected.coefficient && expression.constant === expected.constant;
            } catch {
                return { status: 'invalid', message: 'Write an expression using n, whole numbers, +, −, × or *, and matching brackets.' };
            }
        } else {
            const value = wholeNumberResponse(response, 100);
            if (value === null) return { status: 'invalid', message: 'Enter a whole number from 0 to 100.' };
            correct = value === expected.value;
        }
    }
    return { status: correct ? 'correct' : 'incorrect', message: correct ? 'Correct.' : 'Needs correction. Review the worked solution, then try again.' };
}

function submitAlgebraAnswers(event) {
    event.preventDefault();
    if (document.getElementById('practice-mode').value !== 'interactive') return;
    let correct = 0;
    let unanswered = 0;
    currentProblems.forEach((problem, index) => {
        const result = gradeAlgebraAnswer(problem, readStudentAnswer(problem, index));
        const feedback = document.getElementById(`feedback-${index}`);
        feedback.className = `answer-feedback ${result.status}`;
        feedback.textContent = result.message;
        if (result.status === 'correct') correct++;
        if (result.status === 'unanswered') unanswered++;
        if (result.status === 'correct' || result.status === 'incorrect') {
            const correction = document.createElement('div');
            correction.className = 'worked-correction';
            correction.innerHTML = problem.solutionHtml;
            feedback.appendChild(correction);
        }
    });
    document.getElementById('answer-summary').textContent = `${correct} of ${currentProblems.length} correct. ${unanswered} unanswered. Revise any answers and submit again to update your corrections.`;
}

function updateStudentAnswer(event) {
    const container = event.target.closest('.student-answer');
    if (!container) return;
    const index = Number(container.dataset.questionIndex);
    const problem = currentProblems[index];
    const response = readStudentAnswer(problem, index);
    const preview = document.getElementById(`preview-${index}`);
    if (problem.answer.kind === 'set') preview.innerHTML = renderAlgebraNumberLine(response);
    if (problem.answer.kind === 'model') {
        const groups = wholeNumberResponse(response.groups, 10);
        const units = wholeNumberResponse(response.units, 10);
        preview.innerHTML = groups === null || units === null ? '' : renderAlgebraModel(groups, units);
    }
    document.getElementById(`feedback-${index}`).replaceChildren();
    document.getElementById('answer-summary').textContent = 'Answers changed. Submit answers to check your work.';
}

function openAnswerKey() {
    if (currentProblems.length === 0) return;
    const body = currentProblems.map((problem, index) => `<section class="answer-item">
        <p><strong>${index + 1}. ${topicNames[problem.topic]}</strong></p>
        <div>${problem.promptHtml}</div>
        <div class="answer-step">${problem.solutionHtml}</div>
    </section>`).join('');
    const styles = `
        .answer-item { border: 1px solid #cbd5e1; border-radius: 8px; padding: 16px; line-height: 1.6; break-inside: avoid; }
        .algebra-model { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 12px 0; }
        .variable-box { display: inline-flex; align-items: center; justify-content: center; width: 42px; height: 34px; border: 2px solid #9f1239; border-radius: 4px; font-weight: bold; }
        .unit-dot { width: 12px; height: 12px; border: 2px solid #475569; border-radius: 50%; }
        .algebra-number-line { display: block; width: 100%; max-width: 500px; height: auto; margin: 12px 0; }
    `;
    openAnswerKeyWindow('Grade 5 Beginning Algebra Answer Key', body, styles, false);
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('expression-example').innerHTML = renderAlgebraModel(1, 4);
    document.getElementById('inequality-example').innerHTML = renderAlgebraNumberLine([0, 1, 2, 3]);
    document.getElementById('algebra-practice-form').addEventListener('submit', event => {
        event.preventDefault();
        generateProblems();
    });
    document.getElementById('answer-key-btn').addEventListener('click', openAnswerKey);
    document.getElementById('print-btn').addEventListener('click', () => window.print());
    document.getElementById('practice-mode').addEventListener('change', renderAlgebraProblems);
    document.getElementById('algebra-answer-form').addEventListener('submit', submitAlgebraAnswers);
    document.getElementById('algebra-answer-form').addEventListener('input', updateStudentAnswer);
    generateProblems();
});
