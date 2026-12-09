let currentProblems = [];

const topicNames = {
    compare: 'Compare and match angles',
    units: 'Measure with angle units',
    estimate: 'Estimate with benchmarks',
    measure: 'Read a protractor',
    construct: 'Construct an angle',
    draw: 'Phase 2: Draw from a measure',
    explain: 'Explain protractors'
};
const angleBenchmarks = [45, 90, 135, 180];

function anglePoint(cx, cy, radius, degrees) {
    const radians = degrees * Math.PI / 180;
    return { x: cx + radius * Math.cos(radians), y: cy - radius * Math.sin(radians) };
}

function sectorPath(cx, cy, radius, start, degrees) {
    const first = anglePoint(cx, cy, radius, start);
    const last = anglePoint(cx, cy, radius, start + degrees);
    return `M ${cx} ${cy} L ${first.x} ${first.y} A ${radius} ${radius} 0 0 0 ${last.x} ${last.y} Z`;
}

function raySvg(cx, cy, radius, degrees, className) {
    const tip = anglePoint(cx, cy, radius, degrees);
    const back = anglePoint(cx, cy, radius - 9, degrees);
    const radians = degrees * Math.PI / 180;
    const dx = 4 * Math.sin(radians);
    const dy = 4 * Math.cos(radians);
    return `<g class="${className}"><line x1="${cx}" y1="${cy}" x2="${tip.x}" y2="${tip.y}" stroke="currentColor" stroke-width="2.5"/><polygon points="${tip.x},${tip.y} ${back.x + dx},${back.y + dy} ${back.x - dx},${back.y - dy}" fill="currentColor"/></g>`;
}

function renderAngle(degrees, { start = 0, firstLength = 85, secondLength = 85, unit = null, description = 'An angle with its opening marked.' } = {}) {
    const sectors = unit === null
        ? `<path class="angle-sector" d="${sectorPath(110, 110, 32, start, degrees)}"/>`
        : Array.from({ length: degrees / unit }, (_, index) => `<path class="unit-${index % 2 ? 'odd' : 'even'}" d="${sectorPath(110, 110, 58, start + index * unit, unit)}"/>`).join('');
    return `<svg class="geometry" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220" role="img" aria-label="${description}">${sectors}${raySvg(110, 110, firstLength, start, 'baseline-ray')}${raySvg(110, 110, secondLength, start + degrees, 'moving-ray')}<circle cx="110" cy="110" r="3" fill="#1f2937"/></svg>`;
}

function renderComparison(problem) {
    return `<div class="diagram-pair"><figure>${renderAngle(problem.first, { start: problem.firstStart, firstLength: 60, secondLength: 85, description: 'Angle A. Compare the marked opening.' })}<figcaption>A</figcaption></figure><figure>${renderAngle(problem.second, { start: problem.secondStart, firstLength: 90, secondLength: 55, description: 'Angle B. Compare the marked opening.' })}<figcaption>B</figcaption></figure></div>`;
}

function renderMatchedAngles(problem) {
    const first = anglePoint(110, 110, 85, problem.first);
    const second = anglePoint(110, 110, 85, problem.second);
    return `<p>A: blue solid line. B: brown dashed line. The starting arms and vertices are matched.</p><svg class="geometry" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220" role="img" aria-label="The two angles are aligned at a shared vertex and starting arm."><path d="${sectorPath(110, 110, 32, 0, problem.first)}" fill="#dbeafe"/><path d="${sectorPath(110, 110, 45, 0, problem.second)}" fill="none" stroke="#b45309" stroke-dasharray="4 3"/><line x1="110" y1="110" x2="200" y2="110" stroke="#1f2937" stroke-width="2.5"/><line x1="110" y1="110" x2="${first.x}" y2="${first.y}" stroke="#1d4ed8" stroke-width="3"/><line x1="110" y1="110" x2="${second.x}" y2="${second.y}" stroke="#b45309" stroke-width="3" stroke-dasharray="5 4"/><circle cx="110" cy="110" r="3" fill="#1f2937"/></svg>`;
}

function renderAngleUnits(problem) {
    return `<div class="diagram-pair"><figure>${renderAngle(problem.unit, { firstLength: 65, secondLength: 65, unit: problem.unit, description: 'One small angle unit.' })}<figcaption>1 unit</figcaption></figure><figure>${renderAngle(problem.degrees, { unit: problem.unit, description: 'Angle A is divided into copies of the small angle unit.' })}<figcaption>Angle A</figcaption></figure></div>`;
}

function protractorDrawing(degrees, baseline, showMeasure = false) {
    const start = baseline === 'left' ? 180 : 0;
    const moving = baseline === 'left' ? 180 - degrees : degrees;
    const opening = degrees === null || degrees === 0 ? '' : `<path class="angle-sector" d="${sectorPath(200, 195, 38, Math.min(start, moving), degrees)}"/>`;
    return `${opening}${raySvg(200, 195, 180, start, 'baseline-ray')}${degrees === null ? '' : raySvg(200, 195, 180, moving, 'moving-ray')}<circle cx="200" cy="195" r="3" fill="#1f2937"/><text x="200" y="215" text-anchor="middle" font-size="12">O</text>${showMeasure ? `<text class="angle-measure" x="200" y="238" text-anchor="middle">${degrees}°</text>` : ''}`;
}

function renderProtractorScale() {
    // Both scales use the same physical ticks: the right-hand zero is the inner scale.
    const ticks = Array.from({ length: 181 }, (_, degree) => {
        const outside = anglePoint(200, 195, 165, degree);
        const inside = anglePoint(200, 195, degree % 10 === 0 ? 153 : degree % 5 === 0 ? 157 : 161, degree);
        const outerLabel = anglePoint(200, 195, 142, degree);
        const innerLabel = anglePoint(200, 195, 120, degree);
        const labelOffset = degree === 0 || degree === 180 ? -8 : 3;
        return `<line class="protractor-tick" x1="${inside.x}" y1="${inside.y}" x2="${outside.x}" y2="${outside.y}"/>${degree % 10 === 0 ? `<text class="outer-scale" x="${outerLabel.x}" y="${outerLabel.y + labelOffset}" text-anchor="middle">${180 - degree}</text><text class="inner-scale" x="${innerLabel.x}" y="${innerLabel.y + labelOffset}" text-anchor="middle">${degree}</text>` : ''}`;
    }).join('');
    return `<path class="protractor-shell" d="${sectorPath(200, 195, 165, 0, 180)}"/>${ticks}`;
}

function renderProtractor(degrees, baseline, { constructionIndex = null, showMeasure = false } = {}) {
    const interactive = constructionIndex !== null;
    const attributes = interactive
        ? `data-construction-index="${constructionIndex}" tabindex="0" role="slider" aria-label="Construct angle for question ${constructionIndex + 1}" aria-valuemin="0" aria-valuemax="180" aria-valuenow="${degrees ?? 0}" aria-valuetext="${degrees === null ? 'No second arm placed' : `${degrees} degrees`}" aria-describedby="construction-hint feedback-${constructionIndex}"`
        : `role="img" aria-label="A semicircular protractor with two scales and a starting arm pointing ${baseline}. Each small tick interval is one degree."`;
    return `<svg class="geometry protractor${interactive ? ' construction-canvas' : ''}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 245" ${attributes}>${renderProtractorScale()}<g data-angle-drawing>${protractorDrawing(degrees, baseline, showMeasure)}</g></svg>`;
}

function drawingTurnFromPoint(x, y, start) {
    if (![x, y, start].every(Number.isFinite) || Math.hypot(x - 200, y - 200) < 25) return null;
    const heading = Math.atan2(200 - y, x - 200) * 180 / Math.PI;
    return ((heading - start + 540) % 360) - 180;
}

function drawingAngleFromPoint(x, y, start) {
    const turn = drawingTurnFromPoint(x, y, start);
    return turn === null ? null : Number(Math.abs(turn).toFixed(1));
}

function freeDrawingRays(start, endpoint) {
    let second = '';
    if (endpoint) {
        const turn = drawingTurnFromPoint(endpoint.x, endpoint.y, start);
        const heading = start + turn;
        const length = Math.hypot(endpoint.x - 200, endpoint.y - 200);
        const label = anglePoint(200, 200, Math.min(length + 14, 183), heading);
        second = `${turn === 0 ? '' : `<path class="angle-sector" d="${sectorPath(200, 200, 38, Math.min(start, heading), Math.abs(turn))}"/>`}${raySvg(200, 200, length, heading, 'moving-ray')}<text x="${label.x}" y="${label.y}" text-anchor="middle" font-size="14">B</text>`;
    }
    const label = anglePoint(200, 200, 178, start);
    return `${raySvg(200, 200, 155, start, 'baseline-ray')}${second}<circle cx="200" cy="200" r="4" fill="#1f2937"/><text x="187" y="219" font-size="14">O</text><text x="${label.x}" y="${label.y}" text-anchor="middle" font-size="14">A</text>`;
}

function renderFreeDrawing(problem, { index = null, solution = false } = {}) {
    const endpoint = solution ? anglePoint(200, 200, 155, problem.start + problem.degrees) : index === null ? null : problem.drawing;
    const degrees = endpoint ? drawingAngleFromPoint(endpoint.x, endpoint.y, problem.start) : null;
    const lines = Array.from({ length: 19 }, (_, i) => { const at = 20 + i * 20; return `<line x1="${at}" y1="20" x2="${at}" y2="380"/><line x1="20" y1="${at}" x2="380" y2="${at}"/>`; }).join('');
    const attributes = index === null
        ? 'role="img" aria-label="Angle drawing with a given starting ray OA and vertex O."'
        : `data-draw-index="${index}" tabindex="0" role="slider" aria-label="Draw angle for question ${index + 1}" aria-valuemin="0" aria-valuemax="180" aria-valuenow="${degrees ?? 0}" aria-valuetext="${degrees === null ? 'No second arm drawn' : `${degrees} degrees`}" aria-describedby="construction-hint feedback-${index}"`;
    const guide = index === null ? '' : `<g data-drawing-guide hidden><g transform="translate(0 5)"><g transform="rotate(${-problem.start} 200 195)">${renderProtractorScale()}</g></g></g>`;
    return `<svg class="geometry drawing-sheet${index === null ? '' : ' drawing-canvas'}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" ${attributes}><g class="drawing-grid">${lines}</g>${guide}<g data-free-angle-drawing>${freeDrawingRays(problem.start, endpoint)}</g></svg>`;
}

function nearestAngleBenchmark(degrees) {
    return angleBenchmarks.reduce((nearest, candidate) => Math.abs(candidate - degrees) < Math.abs(nearest - degrees) ? candidate : nearest);
}

function makeAngleProblem(topic, variant, targetDegrees = null) {
    const problem = { topic };
    switch (topic) {
        case 'compare':
            problem.first = randInt(2, 10) * 15;
            problem.second = variant % 3 === 0 ? problem.first + 30 : variant % 3 === 1 ? problem.first : problem.first - 15;
            problem.firstStart = [0, 25, 105, 210][variant % 4];
            problem.secondStart = [120, 200, 15, 80][variant % 4];
            problem.answer = problem.first === problem.second ? 'same' : problem.first > problem.second ? 'a' : 'b';
            problem.choices = [['a', 'Angle A is larger'], ['b', 'Angle B is larger'], ['same', 'The angles are equal']];
            problem.prompt = 'Compare the marked openings. Which angle is larger, or are they equal?';
            problem.explanation = `${problem.answer === 'same' ? 'The openings match, so the angles are equal.' : `Angle ${problem.answer.toUpperCase()} has the wider opening.`} Align the vertices and starting arms. Arm length and drawing direction do not change angle size.`;
            break;
        case 'units':
            problem.unit = [15, 20, 30, 45][variant % 4];
            problem.answer = randInt(2, Math.min(6, Math.floor(180 / problem.unit)));
            problem.degrees = problem.unit * problem.answer;
            problem.prompt = 'Use the small angle as one unit. How many copies fit into angle A without gaps or overlaps?';
            problem.answerLabel = 'Number of angle units';
            problem.explanation = `${problem.answer} copies of the small angle fit the marked opening. Angle A measures ${problem.answer} of these angle units.`;
            break;
        case 'estimate': {
            const estimates = [35, 50, 60, 75, 85, 100, 105, 120, 130, 145, 155, 165, 175];
            problem.degrees = estimates[randInt(0, estimates.length - 1)];
            problem.answer = String(nearestAngleBenchmark(problem.degrees));
            problem.choices = angleBenchmarks.map(degree => [String(degree), `${degree}°`]);
            problem.prompt = 'Estimate the opening. Which benchmark is closest: 45°, 90°, 135°, or 180°?';
            problem.explanation = `${problem.answer}° is the closest of these four benchmarks. The drawn angle measures ${problem.degrees}°; a benchmark gives an estimate of its size.`;
            break;
        }
        case 'measure':
        case 'construct':
            problem.degrees = [randInt(3, 15) * 5, randInt(21, 33) * 5, 90, 180][variant % 4];
            problem.baseline = variant % 2 ? 'left' : 'right';
            problem.answer = problem.degrees;
            problem.constructed = null;
            problem.prompt = topic === 'measure'
                ? `Measure the marked angle. The starting arm points ${problem.baseline}. Use the scale that begins at 0° on that side.`
                : `Construct a ${problem.degrees}° angle above the given starting arm, which points ${problem.baseline}.`;
            problem.answerLabel = 'Angle measure in degrees';
            problem.explanation = `Place the centre at vertex O and follow the ${problem.baseline === 'left' ? 'outer' : 'inner'} scale from its ${problem.baseline}-hand zero. ${topic === 'measure' ? 'The second arm crosses' : 'Mark'} ${problem.degrees}°. ${topic === 'construct' ? 'Draw the second ray from O through that mark.' : 'Each small tick interval is 1°.'}`;
            break;
        case 'draw':
            if (targetDegrees !== null && (!Number.isInteger(targetDegrees) || targetDegrees < 1 || targetDegrees > 180)) throw new Error('Use a whole-degree target from 1 to 180.');
            problem.degrees = targetDegrees ?? (variant % 4 === 2 ? 90 : variant % 4 === 3 ? 180 : randInt(1, 179));
            problem.answer = problem.degrees;
            problem.start = [0, 30, 90, 150, 210, 300][variant % 6];
            problem.drawing = null;
            problem.prompt = `Draw a ${problem.degrees}° angle with vertex O, using OA as the starting ray. Draw the second ray on either side of OA.`;
            problem.explanation = `One possible construction has a ${problem.degrees}° opening. Align the protractor's centre with O and its zero line with OA, mark ${problem.degrees}°, then draw ray OB through the mark. A reflected construction on the other side of OA is also valid.`;
            break;
        case 'explain': {
            const questions = [
                { prompt: "What should the protractor's centre mark line up with?", choices: ['The vertex', 'The tip of an arm', 'The 90° mark'], explanation: 'The vertex is where the rays meet. The protractor counts the turn from this same centre.' },
                { prompt: 'One tick is labelled 40° and 140°. How do you choose the correct scale?', choices: ["Start at the arm's zero", 'Choose the larger reading', 'Choose the smaller reading'], explanation: 'Begin at 0° on the starting arm and follow that scale to the second arm. Estimate first to check whether the angle is acute or obtuse.' },
                { prompt: 'Why are there two numbered scales on a semicircular protractor?', choices: ['To start at zero on either side', 'To measure arm lengths', 'To make every angle acute'], explanation: 'One scale starts from the left, and the other starts from the right. Both count the same equal degree intervals.' },
                { prompt: 'A straight angle is divided into 180 equal parts. How big is one part?', choices: ['1°', '10°', '90°'], explanation: 'A straight angle is 180°. Dividing it into 180 equal parts gives one degree per part.' }
            ];
            const question = questions[variant % questions.length];
            problem.prompt = question.prompt;
            problem.explanation = question.explanation;
            problem.answer = question.choices[0];
            problem.choices = shuffle(question.choices).map(choice => [choice, choice]);
            break;
        }
        default: throw new Error('Unknown angle skill.');
    }
    return problem;
}

function renderProblemDiagram(problem, solution = false) {
    switch (problem.topic) {
        case 'compare': return solution ? renderMatchedAngles(problem) : renderComparison(problem);
        case 'units': return renderAngleUnits(problem);
        case 'estimate': return renderAngle(problem.degrees, { start: 15 });
        case 'measure': return renderProtractor(problem.degrees, problem.baseline, { showMeasure: solution });
        case 'construct': return renderProtractor(solution ? problem.degrees : null, problem.baseline, { showMeasure: solution });
        case 'draw': return renderFreeDrawing(problem, { solution });
        default: return '';
    }
}

function parseAngleNumber(response) {
    // Student responses are numeric text; no expression or markup is executed.
    const source = response.trim();
    if (!/^\d{1,3}(?:\.\d{1,3})?\s*(?:°|degrees?)?$/i.test(source)) return null;
    const value = Number(source.replace(/\s*(?:°|degrees?)$/i, ''));
    return Number.isFinite(value) && value >= 0 && value <= 180 ? value : null;
}

function gradeAngleAnswer(problem, response) {
    if (response === null || response === undefined || String(response).trim() === '') {
        return { status: 'unanswered', message: problem.topic === 'draw' ? 'Draw the second ray from O, then submit.' : problem.topic === 'construct' ? 'Place the second arm on the protractor, then submit.' : 'Choose or enter an answer, then submit.' };
    }
    let correct;
    if (problem.choices) {
        if (!problem.choices.some(([value]) => value === response)) return { status: 'invalid', message: 'Choose one of the listed answers.' };
        correct = response === problem.answer;
    } else {
        const value = typeof response === 'number' && Number.isFinite(response) && response >= 0 && response <= 180 ? response : parseAngleNumber(String(response));
        if (value === null || problem.topic === 'units' && !Number.isInteger(value)) return { status: 'invalid', message: problem.topic === 'units' ? 'Enter a whole number of angle units.' : 'Enter a number of degrees from 0 to 180.' };
        correct = !(problem.topic === 'draw' && value === 0) && Math.abs(value - problem.answer) <= (problem.topic === 'construct' || problem.topic === 'draw' ? 2 : 0);
    }
    return { status: correct ? 'correct' : 'incorrect', message: correct ? 'Correct.' : 'Needs correction. Review the explanation, then try again.' };
}

function constructionAngleFromPoint(x, y, baseline) {
    // Construction stays in the upper semicircle, matching the Grade 5 limit of 180°.
    if (!Number.isFinite(x) || !Number.isFinite(y) || y > 199 || Math.hypot(x - 200, y - 195) < 25) return null;
    const physical = Math.atan2(Math.max(0, 195 - y), x - 200) * 180 / Math.PI;
    return Math.round(baseline === 'left' ? 180 - physical : physical);
}

function generateProblems() {
    if (!document.getElementById('angle-practice-form').reportValidity()) return;
    const selected = document.getElementById('question-type').value;
    const topics = selected === 'mixed' ? Object.keys(topicNames).filter(topic => topic !== 'draw') : [selected];
    const count = Number(document.getElementById('num-questions').value);
    const target = selected === 'draw' && document.getElementById('target-angle').value !== '' ? Number(document.getElementById('target-angle').value) : null;
    // Cycle skills and variants so mixed practice includes both protractor scales.
    currentProblems = shuffle(Array.from({ length: count }, (_, index) => makeAngleProblem(topics[index % topics.length], Math.floor(index / topics.length), target)));
    renderAngleProblems();
    document.getElementById('worksheet-status').textContent = `Generated ${count} ${count === 1 ? 'question' : 'questions'}.`;
}

function renderAngleProblems() {
    const interactive = document.getElementById('practice-mode').value === 'interactive';
    currentProblems.forEach((problem, index) => {
        let diagram = renderProblemDiagram(problem);
        let controls = '';
        const feedback = `<div id="feedback-${index}" class="answer-feedback" aria-live="polite"></div>`;
        if (interactive) {
            if (problem.topic === 'draw') {
                controls = `<p class="problem-note">Drag from O or click to place ray OB. Use the optional protractor to check your opening. A difference of up to 2° is accepted.</p><div class="drawing-tools"><button type="button" data-guide-index="${index}" aria-expanded="false">Show protractor</button><button type="button" data-clear-drawing="${index}">Clear drawing</button></div>${renderFreeDrawing(problem, { index })}`;
                diagram = `<div class="print-only">${diagram}</div>`;
            } else if (problem.topic === 'construct') {
                controls = `<p class="problem-note">Place the second arm on the scale. Arrow keys also move the arm. A difference of up to 2° is accepted.</p>${renderProtractor(problem.constructed, problem.baseline, { constructionIndex: index })}`;
                diagram = `<div class="print-only">${diagram}</div>`;
            } else if (problem.choices) {
                controls = `<label for="answer-${index}">Your answer</label><select id="answer-${index}" aria-describedby="feedback-${index}"><option value="">Choose an answer</option>${problem.choices.map(([value, text]) => `<option value="${value}">${text}</option>`).join('')}</select>`;
            } else {
                controls = `<label for="answer-${index}">${problem.answerLabel}</label><input type="text" id="answer-${index}" inputmode="decimal" maxlength="20" autocomplete="off" aria-describedby="feedback-${index}" required>`;
            }
        }
        const matching = problem.topic === 'compare' ? `<div class="no-print"><button class="match-button" type="button" data-match-index="${index}" aria-controls="match-${index}" aria-expanded="false">Match the starting arms</button><div class="match-overlay" id="match-${index}" hidden>${renderMatchedAngles(problem)}</div></div>` : '';
        problem.questionHtml = `<div class="topic-label">${topicNames[problem.topic]}</div><p class="question-prompt">${problem.prompt}</p>${diagram}${matching}${interactive ? `<div class="student-answer no-print">${controls}${feedback}</div>` : ''}<div class="answer-space${interactive ? ' print-only' : ''}"></div>`;
    });
    renderProblemGrid(currentProblems);
    document.getElementById('answer-actions').hidden = !interactive;
    document.getElementById('answer-summary').hidden = !interactive;
    document.getElementById('answer-summary').textContent = '';
    document.getElementById('answer-key-btn').hidden = interactive;
    document.getElementById('construction-hint').hidden = !interactive;
}

function clearAngleFeedback(index) {
    document.getElementById(`feedback-${index}`).replaceChildren();
    document.getElementById('answer-summary').textContent = 'Answers changed. Submit answers to check your work.';
}

function setConstructedAngle(svg, degrees) {
    const index = Number(svg.dataset.constructionIndex);
    const problem = currentProblems[index];
    problem.constructed = degrees;
    svg.querySelector('[data-angle-drawing]').innerHTML = protractorDrawing(degrees, problem.baseline);
    svg.setAttribute('aria-valuenow', String(degrees));
    svg.setAttribute('aria-valuetext', `${degrees} degrees`);
    clearAngleFeedback(index);
}

function setFreeDrawing(svg, endpoint) {
    const index = Number(svg.dataset.drawIndex);
    const problem = currentProblems[index];
    problem.drawing = endpoint;
    svg.querySelector('[data-free-angle-drawing]').innerHTML = freeDrawingRays(problem.start, endpoint);
    const degrees = endpoint ? drawingAngleFromPoint(endpoint.x, endpoint.y, problem.start) : null;
    svg.setAttribute('aria-valuenow', String(degrees ?? 0));
    svg.setAttribute('aria-valuetext', degrees === null ? 'No second arm drawn' : `${degrees} degrees`);
    clearAngleFeedback(index);
}

function handleDrawingPointer(event) {
    const svg = event.target.closest('svg[data-draw-index]');
    if (!svg || event.type === 'pointermove' && !svg.hasPointerCapture(event.pointerId)) return;
    if (event.type === 'pointerdown' && event.button !== 0) return;
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    event.preventDefault();
    if (event.type === 'pointerdown') { svg.setPointerCapture(event.pointerId); svg.focus(); }
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    const distance = Math.hypot(point.x - 200, point.y - 200);
    if (distance < 25) return;
    const scale = Math.min(1, 170 / distance);
    setFreeDrawing(svg, { x: 200 + (point.x - 200) * scale, y: 200 + (point.y - 200) * scale });
}

function handleDrawingKey(event) {
    const svg = event.target.closest('svg[data-draw-index]');
    if (!svg || !['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const problem = currentProblems[Number(svg.dataset.drawIndex)];
    const current = problem.drawing ? drawingAngleFromPoint(problem.drawing.x, problem.drawing.y, problem.start) : 0;
    const change = (event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : -1) * (event.shiftKey ? 5 : 1);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? 180 : Math.max(0, Math.min(180, current + change));
    setFreeDrawing(svg, anglePoint(200, 200, 155, problem.start + next));
}

function updateDrawingSettings() {
    const drawing = document.getElementById('question-type').value === 'draw';
    document.getElementById('drawing-settings').hidden = !drawing;
    document.getElementById('target-angle').disabled = !drawing;
}

function handleConstructionPointer(event) {
    const svg = event.target.closest('svg[data-construction-index]');
    if (!svg || event.type === 'pointermove' && !svg.hasPointerCapture(event.pointerId)) return;
    if (event.type === 'pointerdown' && event.button !== 0) return;
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    const problem = currentProblems[Number(svg.dataset.constructionIndex)];
    const degrees = constructionAngleFromPoint(point.x, point.y, problem.baseline);
    if (degrees === null) return;
    event.preventDefault();
    if (event.type === 'pointerdown') {
        svg.setPointerCapture(event.pointerId);
        svg.focus();
    }
    setConstructedAngle(svg, degrees);
}

function handleConstructionKey(event) {
    const svg = event.target.closest('svg[data-construction-index]');
    if (!svg || !['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const current = currentProblems[Number(svg.dataset.constructionIndex)].constructed ?? 0;
    const change = (event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : -1) * (event.shiftKey ? 5 : 1);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? 180 : Math.max(0, Math.min(180, current + change));
    setConstructedAngle(svg, next);
}

function renderAngleSolution(problem) {
    return `<p>${problem.explanation}</p>${renderProblemDiagram(problem, true)}`;
}

function submitAngleAnswers(event) {
    event.preventDefault();
    if (document.getElementById('practice-mode').value !== 'interactive') return;
    let correct = 0;
    let unanswered = 0;
    currentProblems.forEach((problem, index) => {
        const response = problem.topic === 'draw' ? problem.drawing ? drawingAngleFromPoint(problem.drawing.x, problem.drawing.y, problem.start) : null : problem.topic === 'construct' ? problem.constructed : document.getElementById(`answer-${index}`).value;
        const result = gradeAngleAnswer(problem, response);
        const feedback = document.getElementById(`feedback-${index}`);
        feedback.className = `answer-feedback ${result.status}`;
        feedback.textContent = result.message;
        if (problem.topic === 'draw' && response !== null) {
            const measurement = document.createElement('p');
            measurement.textContent = `Your drawing measures ${response}°. Target: ${problem.degrees}°.`;
            feedback.appendChild(measurement);
        }
        if (result.status === 'correct') correct++;
        if (result.status === 'unanswered') unanswered++;
        if (result.status === 'correct' || result.status === 'incorrect') {
            const correction = document.createElement('div');
            correction.className = 'worked-correction';
            correction.innerHTML = renderAngleSolution(problem);
            feedback.appendChild(correction);
        }
    });
    document.getElementById('answer-summary').textContent = `${correct} of ${currentProblems.length} correct. ${unanswered} unanswered. Revise your answers and submit again to update the corrections.`;
}

function openAnswerKey() {
    document.getElementById('answer-key-content').innerHTML = currentProblems.map((problem, index) => `<section class="answer-item"><p><strong>${index + 1}. ${topicNames[problem.topic]}</strong></p><p>${problem.prompt}</p>${renderAngleSolution(problem)}</section>`).join('');
    document.getElementById('answer-key-dialog').showModal();
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('matching-example').innerHTML = renderComparison({ first: 60, second: 60, firstStart: 10, secondStart: 125 });
    document.getElementById('units-example').innerHTML = renderAngleUnits({ unit: 30, degrees: 120 });
    document.getElementById('benchmarks-example').innerHTML = angleBenchmarks.map(degree => `<figure>${renderAngle(degree, { description: `${degree}-degree benchmark angle.` })}<figcaption>${degree}°</figcaption></figure>`).join('');
    document.getElementById('protractor-example').innerHTML = renderProtractor(70, 'left', { showMeasure: true });
    document.getElementById('angle-practice-form').addEventListener('submit', event => { event.preventDefault(); generateProblems(); });
    document.getElementById('practice-mode').addEventListener('change', renderAngleProblems);
    document.getElementById('question-type').addEventListener('change', updateDrawingSettings);
    const form = document.getElementById('angle-answer-form');
    form.addEventListener('submit', submitAngleAnswers);
    form.addEventListener('pointerdown', handleConstructionPointer);
    form.addEventListener('pointermove', handleConstructionPointer);
    form.addEventListener('keydown', handleConstructionKey);
    form.addEventListener('pointerdown', handleDrawingPointer);
    form.addEventListener('pointermove', handleDrawingPointer);
    form.addEventListener('keydown', handleDrawingKey);
    form.addEventListener('input', event => {
        if (event.target.id.startsWith('answer-')) clearAngleFeedback(Number(event.target.id.slice(7)));
    });
    form.addEventListener('click', event => {
        const guide = event.target.closest('button[data-guide-index]');
        const clear = event.target.closest('button[data-clear-drawing]');
        if (guide) {
            const svg = form.querySelector(`svg[data-draw-index="${guide.dataset.guideIndex}"]`);
            const group = svg.querySelector('[data-drawing-guide]');
            const visible = group.hasAttribute('hidden');
            group.toggleAttribute('hidden', !visible);
            guide.setAttribute('aria-expanded', String(visible));
            guide.textContent = visible ? 'Hide protractor' : 'Show protractor';
            return;
        }
        if (clear) { setFreeDrawing(form.querySelector(`svg[data-draw-index="${clear.dataset.clearDrawing}"]`), null); return; }
        const button = event.target.closest('button[data-match-index]');
        if (!button) return;
        const overlay = document.getElementById(`match-${button.dataset.matchIndex}`);
        overlay.hidden = !overlay.hidden;
        button.setAttribute('aria-expanded', String(!overlay.hidden));
        button.textContent = overlay.hidden ? 'Match the starting arms' : 'Hide matched angles';
    });
    document.getElementById('answer-key-btn').addEventListener('click', openAnswerKey);
    document.getElementById('close-key-btn').addEventListener('click', () => document.getElementById('answer-key-dialog').close());
    document.getElementById('print-key-btn').addEventListener('click', () => window.print());
    document.getElementById('print-btn').addEventListener('click', () => window.print());
    const parameters = new URLSearchParams(window.location.search);
    if (Object.hasOwn(topicNames, parameters.get('skill'))) document.getElementById('question-type').value = parameters.get('skill');
    if (parameters.get('skill') === 'draw') document.querySelector('.worked-examples').open = false;
    if (['worksheet', 'interactive'].includes(parameters.get('mode'))) document.getElementById('practice-mode').value = parameters.get('mode');
    updateDrawingSettings();
    generateProblems();
});
