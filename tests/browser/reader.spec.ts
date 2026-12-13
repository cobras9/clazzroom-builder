import {expect, test} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {validateLesson} from '../../src/schema';

const lessons = [7, 8, 9].map(number => validateLesson(JSON.parse(
  readFileSync(`content/lessons/lesson-0${number}.json`, 'utf8')
)));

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
    const geometry = await page.locator('.glyph').evaluateAll(glyphs => glyphs.map(glyph => {
      const hanzi = glyph.querySelector('.hanzi')!.getBoundingClientRect();
      const bopo = glyph.querySelector('.bopo')!.getBoundingClientRect();
      const symbols = Array.from(glyph.querySelectorAll('.bopo-symbols > span'))
        .map(symbol => symbol.getBoundingClientRect());
      const tone = glyph.querySelector('.tone');
      const mark = tone?.getBoundingClientRect();
      const unit = glyph.getBoundingClientRect();
      return {
        text: glyph.querySelector('.hanzi')!.textContent,
        right: bopo.left >= hanzi.right,
        stacked: symbols.every((symbol, i) => i === 0 || symbol.top >= symbols[i-1].bottom - 1),
        contained: bopo.right <= unit.right + 1 && bopo.bottom <= unit.bottom + 1,
        tonePosition: !mark || (tone!.classList.contains('neutral')
          ? mark.bottom <= symbols[0].top + 1 && mark.left >= symbols[0].left - 1
          : mark.left >= symbols[0].right - 1 && mark.right <= unit.right + 1),
        top: unit.top
      };
    }));
    expect(geometry.length).toBe(lesson.lines.flatMap(line =>
      line.characters.filter(character => character.zhuyin)).length);
    expect(geometry.filter(unit => !unit.right || !unit.stacked || !unit.contained || !unit.tonePosition)).toEqual([]);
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
