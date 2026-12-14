import {expect, test, type Locator} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {validateLesson} from '../../src/schema';

const lessons = [7, 8, 9, 10, 11, 12].map(number => validateLesson(JSON.parse(
  readFileSync(`content/lessons/lesson-${String(number).padStart(2,"0")}.json`, 'utf8')
)));

async function expectCentredAnnotations(scope:Locator) {
  const geometry = await scope.locator('.glyph').evaluateAll(glyphs => glyphs.map(glyph => {
    const hanziElement = glyph.querySelector('.hanzi')!;
    const hanzi = hanziElement.getBoundingClientRect();
    const bopo = glyph.querySelector('.bopo')!.getBoundingClientRect();
    const symbolElements = Array.from(glyph.querySelectorAll('.bopo-symbols > span'));
    const symbols = symbolElements.map(symbol => symbol.getBoundingClientRect());
    const first = symbols[0];
    const last = symbols[symbols.length-1];
    const tone = glyph.querySelector('.tone');
    const mark = tone?.getBoundingClientRect();
    const unit = glyph.getBoundingClientRect();
    const next = glyph.nextElementSibling?.getBoundingClientRect();
    const middleY = (rect:DOMRect)=>rect.top+rect.height/2;
    const middleX = (rect:DOMRect)=>rect.left+rect.width/2;
    const columnMiddle = (first.top+last.bottom)/2;
    return {
      text: hanziElement.textContent,
      symbolCount: symbols.length,
      right: bopo.left >= hanzi.right,
      centred: Math.abs(columnMiddle-middleY(hanzi)) <= 1,
      enlarged: parseFloat(getComputedStyle(hanziElement).fontSize) >= 44,
      stacked: symbols.every((symbol,i)=>i===0 || symbol.top>=symbols[i-1].bottom-1),
      contained: bopo.right<=unit.right+1 && bopo.top>=unit.top-1 && bopo.bottom<=unit.bottom+1,
      tonePosition: !mark || (tone!.classList.contains('neutral')
        ? Math.abs(middleX(mark)-middleX(first))<=1 &&
          first.top-mark.bottom>=0 && first.top-mark.bottom<=8 &&
          mark.top>=unit.top-1
        : mark.left>=last.right-1 && Math.abs(middleY(mark)-middleY(last))<=1 &&
          mark.right<=unit.right+1),
      colour: !tone || getComputedStyle(tone).color===getComputedStyle(symbolElements[0]).color,
      punctuation: Array.from(glyph.querySelectorAll('.punct')).every(punctuation =>
        Math.abs(middleY(punctuation.getBoundingClientRect())-middleY(hanzi))<=1),
      spacing: !next || Math.abs(middleY(next)-middleY(unit))>1 ||
        (next.left-unit.right>=4 && next.left-unit.right<=6),
      top: unit.top
    };
  }));
  for (const count of [1,2,3]) expect(geometry.some(unit=>unit.symbolCount===count)).toBe(true);
  expect(geometry.filter(unit=>!unit.right || !unit.centred || !unit.enlarged || !unit.stacked ||
    !unit.contained || !unit.tonePosition || !unit.colour || !unit.punctuation || !unit.spacing)).toEqual([]);
  await expect(scope.locator('.sentence > .punct').filter({hasText:/^[，。？！、；：,.?!;:]+$/u})).toHaveCount(0);
  return geometry;
}

for (const lesson of lessons) {
  test(`${lesson.id} vertical annotations, wrapping and controls`, async ({page}) => {
    await page.goto(`#/lessons/${lesson.id}/reading`);
    await expect(page.locator('.reading')).toHaveCount(lesson.lines.length);
    for (const line of lesson.lines) {
      await expect(page.getByRole('group', {name: line.text, exact: true})).toBeVisible();
    }
    if (lesson.lesson === 9) {
      const address = page.locator('.reading').nth(1);
      expect((await address.locator('.hanzi, .punct').allTextContents()).join('')).toBe(lesson.lines[1].text);
      expect((await address.locator('.punct').allTextContents()).filter(text => /^[0-9]$/.test(text))).toEqual(['1','0','0']);
      await expect(page.locator('.punct').filter({hasText:'?'})).toHaveCount(2);
    }
    const geometry = await expectCentredAnnotations(page.locator('#dialogue'));
    expect(geometry.length).toBe(lesson.lines.flatMap(line =>
      line.characters.filter(character => character.zhuyin)).length);
    if (test.info().project.name === 'mobile') {
      expect(new Set(geometry.map(unit => unit.top)).size).toBeGreaterThan(lesson.lines.length);
    }

    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await expect(page.locator('.punct .bopo')).toHaveCount(0);
    await expect(page.locator('.tone').filter({hasText: 'ˉ'})).toHaveCount(0);
    const toggle = page.getByRole('button', {name: '隱藏注音'});
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', {name: '顯示注音'})).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('.bopo')).toHaveCount(0);
    await expect(page.locator('.hanzi')).toHaveCount(geometry.length);
    await page.getByRole('button', {name: '顯示注音'}).click();
    await expect(page.locator('.bopo')).toHaveCount(geometry.length);
    await page.getByRole('button', {name: '下一句 →'}).click();
    await expect(page.locator('.reading.focused')).toHaveCount(1);
    await page.getByRole('button', {name: '全部顯示'}).click();
    await expect(page.locator('.reading.dim')).toHaveCount(0);
    if (lesson.lesson === 9) {
      await page.locator('.reading .sentence').first().screenshot({
        path:`test-results/zhuyin-after-${test.info().project.name}.png`
      });
      await page.locator('.reading .sentence').nth(1).screenshot({
        path:`test-results/zhuyin-second-line-${test.info().project.name}.png`
      });
    }
    await page.screenshot({path: `test-results/${lesson.id}-${test.info().project.name}.png`, fullPage: true});
  });

  test(`${lesson.id} navigation and all random-card decks`, async ({page}) => {
    await page.goto('#/');
    await page.getByRole('link', {name: '進入課程 →'}).nth(lessons.indexOf(lesson)).click();
    await expect(page.getByRole('heading', {level: 1})).toContainText(lesson.title);
    for (const [key, items] of Object.entries(lesson.activities)) {
      const deck = page.locator('.card').filter({has: page.getByRole('heading', {name: key, exact: true})});
      await deck.getByRole('button').click();
      expect(items).toContain(await deck.locator('.big').textContent());
    }
    await page.getByRole('link', {name: '📖 課文閱讀'}).click();
    await expect(page.locator('.reading')).toHaveCount(lesson.lines.length);
    await page.getByRole('link', {name: '← 回教學頁'}).click();
    await page.getByRole('link', {name: '← 所有課程'}).click();
    await expect(page.getByRole('heading', {level: 1})).toContainText('小光頭');
  });
}

test('Studio preview shares centred stacks, final tones and the neutral dot',async({page})=>{
  await page.goto('#/lessons/lesson-09');
  await page.getByRole('link',{name:'✏️ 編輯內容',exact:true}).click();
  const preview=page.getByRole('region',{name:'Classroom 即時預覽'});
  await expect(preview.getByRole('group',{name:lessons[2].lines[0].text,exact:true})).toBeVisible();
  const geometry=await expectCentredAnnotations(preview);
  expect(geometry.length).toBe(lessons[2].lines.flatMap(line=>line.characters.filter(character=>character.zhuyin)).length);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  await preview.getByRole('button',{name:'隱藏注音',exact:true}).click();
  await expect(preview.locator('.bopo')).toHaveCount(0);
  await preview.getByRole('button',{name:'顯示注音',exact:true}).click();
  await expect(preview.locator('.bopo')).toHaveCount(geometry.length);
  await expectCentredAnnotations(preview);
});
