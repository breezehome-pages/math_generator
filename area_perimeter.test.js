const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');
const context = vm.createContext({ document: { addEventListener() {} } });
for (const file of ['practice_page_common.js', 'area_perimeter.js']) {
    vm.runInContext(readFileSync(path.join(__dirname, file), 'utf8'), context, { filename: file });
}

function polygonArea(points) {
    return Math.abs(points.reduce((sum, [x, y], index) => {
        const [nextX, nextY] = points[(index + 1) % points.length];
        return sum + x * nextY - nextX * y;
    }, 0)) / 2;
}

test('area formulas agree with independent polygon geometry', () => {
    for (const kind of ['rectangle', 'parallelogram', 'triangle']) {
        for (let base = 4; base <= 12; base++) {
            for (let height = 3; height <= 9; height++) {
                const shape = { kind, base, height, offset: kind === 'rectangle' ? 0 : 2 };
                const vertices = context.areaShapeVertices(shape);
                assert.equal(context.shapeArea(shape), polygonArea(vertices));
                if (kind === 'rectangle') {
                    const boundary = vertices.reduce((sum, [x, y], index) => {
                        const next = vertices[(index + 1) % vertices.length];
                        return sum + Math.hypot(next[0] - x, next[1] - y);
                    }, 0);
                    assert.equal(context.rectanglePerimeter(shape), boundary);
                }
            }
        }
    }
    assert.equal(context.shapeArea({ kind: 'triangle', base: 7, height: 5 }), 17.5);
});

test('cut-and-slide and doubled-triangle examples conserve area', () => {
    const b = 6, h = 4, s = 2;
    const original = polygonArea([[0, 0], [b, 0], [b + s, h], [s, h]]);
    const rectangle = polygonArea([[s, 0], [b + s, 0], [b + s, h], [s, h]]);
    const removed = polygonArea([[0, 0], [s, 0], [s, h]]);
    const moved = polygonArea([[b, 0], [b + s, 0], [b + s, h]]);
    assert.equal(original, rectangle);
    assert.equal(removed, moved);
    assert.equal(polygonArea([[0, 0], [b, 0], [s, h]]) + polygonArea([[b, 0], [b + s, h], [s, h]]), original);
});

test('equal-area rectangle pairs have exact areas and distinct perimeters', () => {
    for (const area of [12, 18, 24, 30, 36, 40, 48, 60, 72]) {
        const pairs = context.rectanglePairsForArea(area);
        assert.ok(pairs.length >= 3);
        const perimeters = new Set();
        for (const shape of pairs) {
            assert.equal(context.shapeArea(shape), area);
            assert.equal(perimeters.has(context.rectanglePerimeter(shape)), false);
            perimeters.add(context.rectanglePerimeter(shape));
        }
    }
});

test('design grading accepts every valid alternative, including rotated rectangles', () => {
    const problem = context.makeAreaProblem('design', 2);
    for (const shape of context.rectanglePairsForArea(problem.targetArea)) {
        const responses = { length: String(shape.base), width: String(shape.height), perimeter: String(context.rectanglePerimeter(shape)) };
        const expected = context.rectanglePerimeter(shape) === context.rectanglePerimeter(problem.shape) ? 'incorrect' : 'correct';
        assert.equal(context.gradeAreaAnswer(problem, responses).status, expected);
        assert.equal(context.gradeAreaAnswer(problem, { ...responses, length: responses.width, width: responses.length }).status, expected);
    }
    const good = problem.alternative;
    const answers = { length: String(good.base), width: String(good.height), perimeter: String(context.rectanglePerimeter(good)) };
    assert.equal(context.gradeAreaAnswer(problem, { ...answers, perimeter: String(Number(answers.perimeter) + 1) }).status, 'incorrect');
    assert.equal(context.gradeAreaAnswer(problem, { ...answers, length: '0' }).status, 'invalid');
    assert.equal(context.gradeAreaAnswer(problem, { ...answers, width: '2.5' }).status, 'invalid');
    assert.equal(context.gradeAreaAnswer(problem, { ...answers, width: '100000' }).status, 'invalid');
});

test('numeric grading handles half-square units and rejects malformed answers', () => {
    const problem = { topic: 'triangle', fields: [{ key: 'area', value: 17.5 }] };
    assert.equal(context.gradeAreaAnswer(problem, { area: '17.50' }).status, 'correct');
    assert.equal(context.gradeAreaAnswer(problem, { area: '35' }).status, 'incorrect');
    assert.equal(context.gradeAreaAnswer(problem, { area: '' }).status, 'unanswered');
    for (const area of ['NaN', 'Infinity', '-17.5', '7*5/2', '17.5 cm²', '<svg>', '1e4']) {
        assert.equal(context.gradeAreaAnswer(problem, { area }).status, 'invalid', area);
    }
});

test('all generated skills have consistent dimensions, units, answers, and renderable diagrams', () => {
    for (const topic of ['rectangle', 'parallelogram', 'triangle', 'compare', 'design', 'context']) {
        for (let variant = 0; variant < 8; variant++) {
            for (let sample = 0; sample < 25; sample++) {
                const problem = context.makeAreaProblem(topic, variant);
                assert.equal(context.shapeArea(problem.shape), polygonArea(context.areaShapeVertices(problem.shape)));
                const answers = topic === 'design'
                    ? { length: String(problem.alternative.base), width: String(problem.alternative.height), perimeter: String(context.rectanglePerimeter(problem.alternative)) }
                    : Object.fromEntries(problem.fields.map(field => [field.key, String(field.value)]));
                assert.equal(context.gradeAreaAnswer(problem, answers).status, 'correct', `${topic} variant ${variant}`);
                if (topic === 'compare' || topic === 'design') {
                    assert.equal(context.shapeArea(problem.shape), context.shapeArea(problem.alternative));
                    assert.notEqual(context.rectanglePerimeter(problem.shape), context.rectanglePerimeter(problem.alternative));
                }
                if (topic === 'context') assert.equal(problem.fields[0].unit, problem.context === 0 ? 'm' : 'm²');
                assert.doesNotMatch(context.renderAreaDiagram(problem) + context.renderAreaSolution(problem), /NaN|Infinity|undefined/);
            }
        }
    }
});
