let currentProblems = [];
const areaTopics = {
    rectangle: 'Rectangle area and perimeter',
    parallelogram: 'Parallelogram area',
    triangle: 'Triangle area',
    compare: 'Same area, different perimeters',
    design: 'Design a rectangle with the same area',
    context: 'Word problems'
};

function areaShapeVertices(shape) {
    const b = shape.base, h = shape.height, s = shape.offset || 0;
    if (shape.kind === 'triangle') return [[0, 0], [b, 0], [s, h]];
    return [[0, 0], [b, 0], [b + s, h], [s, h]];
}

function shapeArea(shape) {
    return shape.base * shape.height / (shape.kind === 'triangle' ? 2 : 1);
}

function rectanglePerimeter(shape) {
    return 2 * (shape.base + shape.height);
}

function rectanglePairsForArea(area) {
    const pairs = [];
    for (let height = 1; height * height <= area; height++) {
        if (area % height === 0) pairs.push({ kind: 'rectangle', base: area / height, height, unit: 'cm' });
    }
    return pairs;
}

function renderAreaShape(shape, { grid = false, cut = false, rearranged = false, doubled = false, scale = null } = {}) {
    const b = shape.base, h = shape.height, s = shape.offset || 0, unit = shape.unit || 'cm';
    const width = b + (shape.kind === 'parallelogram' || doubled ? s : 0);
    const size = scale ?? Math.min(260 / width, 160 / h);
    const left = (400 - width * size) / 2;
    const point = ([x, y]) => `${left + x * size},${220 - y * size}`;
    const polygon = points => points.map(point).join(' ');
    const vertices = rearranged ? [[s, 0], [b + s, 0], [b + s, h], [s, h]] : areaShapeVertices(shape);
    let decorations = '';
    if (grid && shape.kind === 'rectangle') {
        for (let x = 1; x < b; x++) decorations += `<line class="shape-grid" x1="${left + x * size}" y1="220" x2="${left + x * size}" y2="${220 - h * size}"/>`;
        for (let y = 1; y < h; y++) decorations += `<line class="shape-grid" x1="${left}" y1="${220 - y * size}" x2="${left + b * size}" y2="${220 - y * size}"/>`;
    }
    if (cut) {
        const piece = rearranged ? [[b, 0], [b + s, 0], [b + s, h]] : [[0, 0], [s, 0], [s, h]];
        decorations += `<polygon class="cut-piece" points="${polygon(piece)}"/>`;
    }
    if (doubled) decorations += `<polygon class="second-triangle" points="${polygon([[b, 0], [b + s, h], [s, h]])}"/>`;
    const heightX = left + s * size;
    const heightLine = shape.kind === 'rectangle' ? '' : `<line class="height-line" x1="${heightX}" y1="220" x2="${heightX}" y2="${220 - h * size}"/><path class="right-angle" d="M ${heightX} 210 H ${heightX + 10} V 220"/>`;
    const baseStart = rearranged ? s : 0;
    const heightLabelX = shape.kind === 'rectangle' ? left + b * size + 12 : heightX + 12;
    const description = rearranged ? 'Rectangle rearranged from a parallelogram' : doubled ? 'Two matching triangles forming a parallelogram' : shape.kind;
    // Equal horizontal and vertical scales keep perpendicular heights geometrically accurate.
    return `<svg class="geometry" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 280" role="img" aria-label="${description}, base ${b} ${unit}, perpendicular height ${h} ${unit}."><polygon class="shape-body" points="${polygon(vertices)}"/>${decorations}${heightLine}<text class="dimension-label" x="${left + (baseStart + b / 2) * size}" y="252" text-anchor="middle">${b} ${unit}</text><text class="dimension-label" x="${heightLabelX}" y="${220 - h * size / 2}" dominant-baseline="middle">${h} ${unit}${shape.kind === 'rectangle' ? '' : ' height'}</text></svg>`;
}

function renderRectanglePair(first, second) {
    const scale = Math.min(250 / Math.max(first.base, second.base), 160 / Math.max(first.height, second.height));
    return `<div class="diagram-pair"><figure>${renderAreaShape(first, { scale })}<figcaption>A</figcaption></figure><figure>${renderAreaShape(second, { scale })}<figcaption>B</figcaption></figure></div>`;
}

function renderDesignGrid() {
    const lines = [];
    for (let x = 40; x <= 360; x += 20) lines.push(`<line x1="${x}" y1="20" x2="${x}" y2="200"/>`);
    for (let y = 20; y <= 200; y += 20) lines.push(`<line x1="40" y1="${y}" x2="360" y2="${y}"/>`);
    return `<svg class="geometry" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 220" role="img" aria-label="Blank grid for a labelled rectangle sketch; choose a suitable scale."><g stroke="#cbd5e1" stroke-width="1">${lines.join('')}</g></svg>`;
}

function makeAreaProblem(topic, variant) {
    const shape = { kind: topic === 'triangle' || topic === 'parallelogram' ? topic : 'rectangle', base: randInt(4, 12), height: randInt(3, 9), unit: 'cm' };
    if (shape.kind !== 'rectangle') shape.offset = randInt(1, Math.min(3, shape.base - 1));
    const problem = { topic, shape, fields: [] };
    const numeric = (key, label, unit, value) => ({ key, label, unit, value });
    if (topic === 'rectangle') {
        problem.prompt = 'Find the area and perimeter of this rectangle.';
        problem.fields = [numeric('area', 'Area', 'cm²', shapeArea(shape)), numeric('perimeter', 'Perimeter', 'cm', rectanglePerimeter(shape))];
    } else if (topic === 'parallelogram' || topic === 'triangle') {
        problem.prompt = `Find the area of the ${topic}. Use the labelled base and perpendicular height.`;
        problem.fields = [numeric('area', 'Area', 'cm²', shapeArea(shape))];
    } else if (topic === 'compare' || topic === 'design') {
        const areas = [12, 18, 24, 30, 36, 40, 48, 60, 72];
        problem.targetArea = areas[variant % areas.length];
        const pairs = rectanglePairsForArea(problem.targetArea).filter(pair => pair.height >= 2);
        const first = randInt(0, pairs.length - 1);
        const second = (first + 1) % pairs.length;
        problem.shape = pairs[first];
        problem.alternative = pairs[second];
        problem.wide = true;
        if (topic === 'compare') {
            problem.prompt = `Both rectangles have area ${problem.targetArea} cm². Find each perimeter, then choose which needs less edging.`;
            problem.fields = [numeric('firstPerimeter', 'Perimeter of A', 'cm', rectanglePerimeter(problem.shape)), numeric('secondPerimeter', 'Perimeter of B', 'cm', rectanglePerimeter(problem.alternative)), { key: 'smaller', label: 'Smaller perimeter', options: [['a', 'Rectangle A'], ['b', 'Rectangle B']], value: rectanglePerimeter(problem.shape) < rectanglePerimeter(problem.alternative) ? 'a' : 'b' }];
        } else {
            problem.prompt = `Design a rectangle with area ${problem.targetArea} cm² and a different perimeter from the rectangle shown. Use positive whole-number side lengths. Sketch it, choose a suitable scale, and label the dimensions.`;
            problem.fields = [numeric('length', 'Your rectangle’s length', 'cm'), numeric('width', 'Your rectangle’s width', 'cm'), numeric('perimeter', 'Your rectangle’s perimeter', 'cm')];
        }
    } else if (topic === 'context') {
        shape.unit = 'm';
        problem.context = variant % 3;
        if (problem.context === 0) {
            problem.gate = randInt(1, 3);
            problem.prompt = `A rectangular garden is ${shape.base} m long and ${shape.height} m wide. A ${problem.gate} m gate occupies part of its boundary. How many metres of fencing are needed for the rest?`;
            problem.fields = [numeric('fence', 'Fencing needed', 'm', rectanglePerimeter(shape) - problem.gate)];
        } else if (problem.context === 1) {
            problem.prompt = `A rectangular reading mat is ${shape.base} m long and ${shape.height} m wide. What floor area does it cover?`;
            problem.fields = [numeric('area', 'Area covered', 'm²', shapeArea(shape))];
        } else {
            shape.kind = 'triangle';
            shape.offset = randInt(1, shape.base - 1);
            problem.prompt = `A triangular sail has base ${shape.base} m and perpendicular height ${shape.height} m. How many square metres of fabric cover one side?`;
            problem.fields = [numeric('area', 'Fabric area', 'm²', shapeArea(shape))];
        }
    } else throw new Error('Unknown area skill.');
    return problem;
}

function parseAreaNumber(text) {
    const source = String(text).trim();
    if (!/^\d{1,6}(?:\.\d{1,3})?$/.test(source)) return null;
    const value = Number(source);
    return Number.isFinite(value) && value <= 100000 ? value : null;
}

function gradeAreaAnswer(problem, responses) {
    if (problem.fields.some(field => String(responses[field.key] ?? '').trim() === '')) return { status: 'unanswered', message: 'Complete each answer for this question, then submit.' };
    const values = {};
    for (const field of problem.fields) {
        const response = responses[field.key];
        if (field.options) {
            if (!field.options.some(([value]) => value === response)) return { status: 'invalid', message: 'Choose one of the listed rectangles.' };
            values[field.key] = response;
        } else {
            const value = parseAreaNumber(response);
            if (value === null) return { status: 'invalid', message: 'Enter numbers in the boxes. Units are provided beside each label.' };
            values[field.key] = value;
        }
    }
    let correct;
    if (problem.topic === 'design') {
        const { length, width, perimeter } = values;
        if (![length, width].every(value => Number.isInteger(value) && value > 0 && value <= problem.targetArea)) return { status: 'invalid', message: `Use positive whole-number side lengths up to ${problem.targetArea} cm.` };
        correct = length * width === problem.targetArea && perimeter === 2 * (length + width) && perimeter !== rectanglePerimeter(problem.shape);
    } else correct = problem.fields.every(field => values[field.key] === field.value);
    return { status: correct ? 'correct' : 'incorrect', message: correct ? 'Correct.' : 'Needs correction. Review the calculations, then try again.' };
}

function renderAreaDiagram(problem) {
    if (problem.topic === 'compare') return renderRectanglePair(problem.shape, problem.alternative);
    return renderAreaShape(problem.shape, { grid: problem.shape.kind === 'rectangle' && problem.topic === 'rectangle' });
}

function areaCalculation(shape) {
    const unit = shape.unit || 'cm';
    return `Area = ${shape.base} × ${shape.height}${shape.kind === 'triangle' ? ' ÷ 2' : ''} = ${shapeArea(shape)} ${unit}².`;
}

function perimeterCalculation(shape) {
    return `Perimeter = ${shape.base} + ${shape.height} + ${shape.base} + ${shape.height} = ${rectanglePerimeter(shape)} ${shape.unit || 'cm'}.`;
}

function renderAreaSolution(problem) {
    const shape = problem.shape;
    if (problem.topic === 'compare') return `<p>Both areas are ${problem.targetArea} cm².</p><p>A: ${perimeterCalculation(shape)}</p><p>B: ${perimeterCalculation(problem.alternative)}</p><p><strong>Rectangle ${rectanglePerimeter(shape) < rectanglePerimeter(problem.alternative) ? 'A' : 'B'} needs less edging.</strong></p>${renderRectanglePair(shape, problem.alternative)}`;
    if (problem.topic === 'design') return `<p>One possible design is ${problem.alternative.base} cm × ${problem.alternative.height} cm. Other designs can also satisfy the conditions.</p><p>${areaCalculation(problem.alternative)}</p><p>${perimeterCalculation(problem.alternative)}</p><p>The original perimeter is ${rectanglePerimeter(shape)} cm, so these rectangles have equal areas and different perimeters.</p>${renderAreaShape(problem.alternative)}`;
    if (problem.topic === 'context' && problem.context === 0) return `<p>${perimeterCalculation(shape)}</p><p class="solution-calculation">Fencing = ${rectanglePerimeter(shape)} − ${problem.gate} = ${problem.fields[0].value} m.</p><p>The gate occupies part of the boundary.</p>${renderAreaShape(shape)}`;
    return `<p class="solution-calculation">${areaCalculation(shape)}</p>${problem.topic === 'rectangle' ? `<p>${perimeterCalculation(shape)}</p>` : ''}${shape.kind === 'triangle' ? '<p>A triangle covers half the area of a parallelogram with the same base and height.</p>' : shape.kind === 'parallelogram' ? '<p>Rearrange an end triangle to make a rectangle with the same base and perpendicular height.</p>' : ''}${renderAreaShape(shape)}`;
}

function generateProblems() {
    if (!document.getElementById('area-practice-form').reportValidity()) return;
    const selected = document.getElementById('question-type').value;
    const topics = selected === 'mixed' ? Object.keys(areaTopics) : [selected];
    const count = Number(document.getElementById('num-questions').value);
    currentProblems = shuffle(Array.from({ length: count }, (_, index) => makeAreaProblem(topics[index % topics.length], Math.floor(index / topics.length))));
    renderAreaProblems();
    document.getElementById('worksheet-status').textContent = `Generated ${count} ${count === 1 ? 'question' : 'questions'}.`;
}

function renderAreaProblems() {
    const interactive = document.getElementById('practice-mode').value === 'interactive';
    currentProblems.forEach((problem, index) => {
        const fields = problem.fields.map(field => {
            const id = `answer-${index}-${field.key}`;
            const label = `${field.label}${field.unit ? ` (${field.unit})` : ''}`;
            const input = field.options ? `<select id="${id}" aria-describedby="feedback-${index}"><option value="">Choose a rectangle</option>${field.options.map(([value, text]) => `<option value="${value}">${text}</option>`).join('')}</select>` : `<input type="text" id="${id}" inputmode="decimal" maxlength="20" autocomplete="off" aria-describedby="response-hint feedback-${index}" required>`;
            return `<div class="answer-field"><label for="${id}">${label}</label>${input}</div>`;
        }).join('');
        const spaces = `<div class="worksheet-labels${interactive ? ' print-only' : ''}">${problem.fields.map(field => `${field.label}: __________ ${field.unit || ''}<br>`).join('')}</div><div class="answer-space${interactive ? ' print-only' : ''}"></div>`;
        problem.questionHtml = `<div class="topic-label">${areaTopics[problem.topic]}</div><p class="question-prompt">${problem.prompt}</p>${renderAreaDiagram(problem)}${problem.topic === 'design' ? `<div class="${interactive ? 'print-only' : ''}">${renderDesignGrid()}</div>` : ''}${interactive ? `<div class="student-answer no-print"><div class="answer-fields">${fields}</div>${problem.topic === 'design' ? `<div class="design-preview" id="design-preview-${index}"></div>` : ''}<div class="answer-feedback" id="feedback-${index}" aria-live="polite"></div></div>` : ''}${spaces}`;
    });
    renderProblemGrid(currentProblems);
    document.getElementById('answer-actions').hidden = !interactive;
    document.getElementById('answer-summary').hidden = !interactive;
    document.getElementById('answer-summary').textContent = '';
    document.getElementById('answer-key-btn').hidden = interactive;
}

function readAreaResponses(problem, index) {
    return Object.fromEntries(problem.fields.map(field => [field.key, document.getElementById(`answer-${index}-${field.key}`).value]));
}

function submitAreaAnswers(event) {
    event.preventDefault();
    if (document.getElementById('practice-mode').value !== 'interactive') return;
    let correct = 0, unanswered = 0;
    currentProblems.forEach((problem, index) => {
        const result = gradeAreaAnswer(problem, readAreaResponses(problem, index));
        const feedback = document.getElementById(`feedback-${index}`);
        feedback.className = `answer-feedback ${result.status}`;
        feedback.textContent = result.message;
        if (result.status === 'correct') correct++;
        if (result.status === 'unanswered') unanswered++;
        if (result.status === 'correct' || result.status === 'incorrect') {
            const correction = document.createElement('div');
            correction.className = 'worked-correction';
            correction.innerHTML = renderAreaSolution(problem);
            feedback.appendChild(correction);
        }
    });
    document.getElementById('answer-summary').textContent = `${correct} of ${currentProblems.length} correct. ${unanswered} unanswered. Revise your answers and submit again to update the corrections.`;
}

function updateAreaAnswer(event) {
    if (!event.target.id.startsWith('answer-')) return;
    const index = Number(event.target.id.split('-')[1]);
    const problem = currentProblems[index];
    document.getElementById(`feedback-${index}`).replaceChildren();
    document.getElementById('answer-summary').textContent = 'Answers changed. Submit answers to check your work.';
    if (problem.topic === 'design') {
        const values = readAreaResponses(problem, index);
        const base = parseAreaNumber(values.length), height = parseAreaNumber(values.width);
        const valid = [base, height].every(value => Number.isInteger(value) && value > 0 && value <= problem.targetArea);
        document.getElementById(`design-preview-${index}`).innerHTML = valid ? `<p>Your rectangle:</p>${renderAreaShape({ kind: 'rectangle', base, height, unit: 'cm' })}` : '';
    }
}

function openAnswerKey() {
    document.getElementById('answer-key-content').innerHTML = currentProblems.map((problem, index) => `<section class="answer-item"><p><strong>${index + 1}. ${areaTopics[problem.topic]}</strong></p><p>${problem.prompt}</p>${renderAreaSolution(problem)}</section>`).join('');
    document.getElementById('answer-key-dialog').showModal();
}

document.addEventListener('DOMContentLoaded', () => {
    const rectangle = { kind: 'rectangle', base: 6, height: 4, unit: 'cm' };
    const parallelogram = { kind: 'parallelogram', base: 6, height: 4, offset: 2, unit: 'cm' };
    const triangle = { kind: 'triangle', base: 6, height: 4, offset: 2, unit: 'cm' };
    document.getElementById('rectangle-example').innerHTML = renderAreaShape(rectangle, { grid: true });
    document.getElementById('parallelogram-example').innerHTML = `<div class="diagram-pair"><figure>${renderAreaShape(parallelogram, { cut: true })}<figcaption>Cut</figcaption></figure><figure>${renderAreaShape(parallelogram, { cut: true, rearranged: true })}<figcaption>Slide</figcaption></figure></div>`;
    document.getElementById('triangle-example').innerHTML = renderAreaShape(triangle, { doubled: true });
    document.getElementById('comparison-example').innerHTML = renderRectanglePair(rectangle, { kind: 'rectangle', base: 8, height: 3, unit: 'cm' });
    document.getElementById('area-practice-form').addEventListener('submit', event => { event.preventDefault(); generateProblems(); });
    document.getElementById('practice-mode').addEventListener('change', renderAreaProblems);
    document.getElementById('area-answer-form').addEventListener('submit', submitAreaAnswers);
    document.getElementById('area-answer-form').addEventListener('input', updateAreaAnswer);
    document.getElementById('answer-key-btn').addEventListener('click', openAnswerKey);
    document.getElementById('close-key-btn').addEventListener('click', () => document.getElementById('answer-key-dialog').close());
    document.getElementById('print-key-btn').addEventListener('click', () => window.print());
    document.getElementById('print-btn').addEventListener('click', () => window.print());
    generateProblems();
});
