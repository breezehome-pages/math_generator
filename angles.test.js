const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const context = vm.createContext({ document: { addEventListener() {} } });
for (const file of ['practice_page_common.js', 'angles.js']) {
    vm.runInContext(readFileSync(path.join(__dirname, file), 'utf8'), context, { filename: file });
}

test('ray geometry preserves angle size across rotations and unequal arm lengths', () => {
    for (const degrees of [15, 30, 45, 70, 90, 120, 165, 180]) {
        for (const start of [0, 25, 105, 210]) {
            const a = context.anglePoint(110, 110, 60, start);
            const b = context.anglePoint(110, 110, 85, start + degrees);
            const dot = (a.x - 110) * (b.x - 110) + (a.y - 110) * (b.y - 110);
            const measured = Math.acos(Math.max(-1, Math.min(1, dot / (60 * 85)))) * 180 / Math.PI;
            assert.ok(Math.abs(measured - degrees) < 1e-5, `${degrees}° at rotation ${start}°`);
        }
    }
});

test('construction maps every degree correctly from both protractor zeros', () => {
    for (const baseline of ['left', 'right']) {
        for (let degrees = 0; degrees <= 180; degrees++) {
            const physical = baseline === 'left' ? 180 - degrees : degrees;
            const radians = physical * Math.PI / 180;
            const x = 200 + 165 * Math.cos(radians);
            const y = 195 - 165 * Math.sin(radians);
            assert.equal(context.constructionAngleFromPoint(x, y, baseline), degrees);
        }
    }
    assert.equal(context.constructionAngleFromPoint(200, 195, 'right'), null);
    assert.equal(context.constructionAngleFromPoint(240, 220, 'right'), null);
    assert.equal(context.constructionAngleFromPoint(NaN, 100, 'left'), null);
});

test('protractors have 180 equal one-degree intervals and oppositely numbered scales', () => {
    const svg = context.renderProtractor(70, 'left');
    assert.equal((svg.match(/class="protractor-tick"/g) || []).length, 181);
    const outer = [...svg.matchAll(/class="outer-scale"[^>]*>(\d+)<\/text>/g)].map(match => Number(match[1]));
    const inner = [...svg.matchAll(/class="inner-scale"[^>]*>(\d+)<\/text>/g)].map(match => Number(match[1]));
    assert.deepEqual(inner, Array.from({ length: 19 }, (_, index) => index * 10));
    assert.deepEqual(outer, Array.from({ length: 19 }, (_, index) => 180 - index * 10));
    for (let degree = 0; degree <= 180; degree++) {
        const p = context.anglePoint(200, 195, 165, degree);
        assert.ok(p.x >= 35 - 1e-9 && p.x <= 365 + 1e-9);
        assert.ok(p.y >= 30 - 1e-9 && p.y <= 195 + 1e-9);
        assert.ok(Math.abs(Math.hypot(p.x - 200, p.y - 195) - 165) < 1e-9);
    }
});

test('measurement grading accepts degree notation and rejects malformed or out-of-range input', () => {
    const problem = { topic: 'measure', answer: 70 };
    for (const answer of ['70', '70°', '70 degrees', '70.0 degree', ' 70 ° ']) {
        assert.equal(context.gradeAngleAnswer(problem, answer).status, 'correct', answer);
    }
    assert.equal(context.gradeAngleAnswer(problem, '71').status, 'incorrect');
    assert.equal(context.gradeAngleAnswer(problem, '').status, 'unanswered');
    for (const answer of ['-70', '181', 'Infinity', 'NaN', '7e1', '0x46', '35+35', '<svg>', 'alert(1)']) {
        assert.equal(context.gradeAngleAnswer(problem, answer).status, 'invalid', answer);
    }
    assert.equal(context.gradeAngleAnswer({ topic: 'units', answer: 4 }, '4.5').status, 'invalid');
});

test('construction grading uses the disclosed two-degree tolerance and requires an arm', () => {
    const problem = { topic: 'construct', answer: 70 };
    for (const answer of [68, 69, 70, 71, 72]) assert.equal(context.gradeAngleAnswer(problem, answer).status, 'correct');
    for (const answer of [67, 73]) assert.equal(context.gradeAngleAnswer(problem, answer).status, 'incorrect');
    assert.equal(context.gradeAngleAnswer(problem, null).status, 'unanswered');
    assert.equal(context.gradeAngleAnswer({ topic: 'construct', answer: 180 }, 178).status, 'correct');
    assert.equal(context.gradeAngleAnswer({ topic: 'construct', answer: 180 }, 181).status, 'invalid');
});

test('all generated skills stay within Grade 5 scope and have consistent answers', () => {
    for (const topic of ['compare', 'units', 'estimate', 'measure', 'construct', 'explain']) {
        for (let variant = 0; variant < 8; variant++) {
            for (let sample = 0; sample < 25; sample++) {
                const problem = context.makeAngleProblem(topic, variant);
                assert.equal(context.gradeAngleAnswer(problem, problem.answer).status, 'correct');
                assert.ok(problem.prompt.length > 0 && problem.explanation.length > 0);
                if (problem.choices) assert.equal(problem.choices.filter(([value]) => value === problem.answer).length, 1);
                if (topic === 'compare') {
                    assert.ok(problem.first > 0 && problem.first <= 180 && problem.second > 0 && problem.second <= 180);
                    assert.equal(problem.answer, problem.first === problem.second ? 'same' : problem.first > problem.second ? 'a' : 'b');
                } else if (topic === 'units') {
                    assert.ok(Number.isInteger(problem.answer) && problem.answer >= 2 && problem.answer <= 6);
                    assert.ok(problem.degrees <= 180);
                    assert.equal(problem.unit * problem.answer, problem.degrees);
                    assert.equal((context.renderAngleUnits(problem).match(/class="unit-(?:odd|even)"/g) || []).length, problem.answer + 1);
                } else if (topic === 'estimate') {
                    const distance = Math.abs(Number(problem.answer) - problem.degrees);
                    for (const benchmark of [45, 90, 135, 180]) assert.ok(distance <= Math.abs(benchmark - problem.degrees));
                } else if (topic === 'measure' || topic === 'construct') {
                    assert.ok(problem.degrees > 0 && problem.degrees <= 180 && problem.degrees % 5 === 0);
                    assert.equal(problem.baseline, variant % 2 ? 'left' : 'right');
                }
                assert.doesNotMatch(context.renderProblemDiagram(problem), /NaN|Infinity|undefined/);
            }
        }
    }
});

test('phase 2 measures both sides of every rotated starting ray', () => {
    for (const start of [0, 30, 90, 150, 210, 300]) {
        for (const degrees of [1, 15, 37, 67, 90, 125, 179, 180]) {
            for (const direction of [-1, 1]) {
                const radians = (start + direction * degrees) * Math.PI / 180;
                const x = 200 + 155 * Math.cos(radians), y = 200 - 155 * Math.sin(radians);
                assert.equal(context.drawingAngleFromPoint(x, y, start), degrees);
            }
        }
    }
    assert.equal(context.drawingAngleFromPoint(200, 200, 0), null);
    assert.equal(context.drawingAngleFromPoint(NaN, 100, 0), null);
});

test('phase 2 supports custom numerical targets and rejects values beyond Grade 5 scope', () => {
    for (const degrees of [1, 37, 67, 90, 179, 180]) {
        const problem = context.makeAngleProblem('draw', 3, degrees);
        assert.equal(problem.degrees, degrees);
        assert.equal(context.gradeAngleAnswer(problem, degrees).status, 'correct');
        assert.equal(context.gradeAngleAnswer(problem, null).status, 'unanswered');
        assert.equal(context.gradeAngleAnswer(problem, 0).status, 'incorrect');
    }
    for (const target of [-1, 0, 180.5, 181, NaN, Infinity]) assert.throws(() => context.makeAngleProblem('draw', 0, target));
    const problem = context.makeAngleProblem('draw', 0, 67);
    assert.equal(context.gradeAngleAnswer(problem, 65.1).status, 'correct');
    assert.equal(context.gradeAngleAnswer(problem, 69.1).status, 'incorrect');
});

test('phase 2 worksheets start blank and solutions show the requested opening', () => {
    for (let variant = 0; variant < 12; variant++) {
        const problem = context.makeAngleProblem('draw', variant, 67);
        assert.equal(problem.drawing, null);
        const blank = context.renderFreeDrawing(problem);
        const solution = context.renderFreeDrawing(problem, { solution: true });
        assert.equal((blank.match(/class="moving-ray"/g) || []).length, 0);
        assert.equal((solution.match(/class="moving-ray"/g) || []).length, 1);
        assert.doesNotMatch(blank + solution, /NaN|Infinity|undefined/);
        const ray = solution.match(/class="moving-ray"><line[^>]*x2="([^"]+)" y2="([^"]+)"/);
        assert.ok(ray);
        assert.equal(context.drawingAngleFromPoint(Number(ray[1]), Number(ray[2]), problem.start), 67);
    }
});
