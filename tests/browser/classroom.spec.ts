import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {validateLesson} from '../../src/schema';
import {sentencePuzzles} from '../../src/sentenceGame';

const lessons=[7,8,9,10,11,12].map(number=>validateLesson(JSON.parse(
  readFileSync(`content/lessons/lesson-${String(number).padStart(2,"0")}.json`,'utf8')
)));

for (const lesson of lessons) {
  test(`${lesson.id} sidebar navigates every Classroom section`,async({page})=>{
    await page.goto(`#/lessons/${lesson.id}`);
    const nav=page.getByRole('navigation',{name:`第 ${lesson.lesson} 課目錄`});
    await expect(nav.getByRole('link',{name:'課程總覽'})).toHaveAttribute('aria-current','page');
    await expect(page.getByRole('heading',{level:1})).toContainText(lesson.title);

    await nav.getByRole('link',{name:'核心句型'}).click();
    await expect(nav.getByRole('link',{name:'核心句型'})).toHaveAttribute('aria-current','page');
    for (const pattern of lesson.patterns) await expect(page.getByRole('heading',{name:pattern,exact:true})).toBeVisible();
    await expect(page.getByRole('heading',{name:'🎴 抽牌遊戲'})).toHaveCount(0);

    await nav.getByRole('link',{name:'抽牌遊戲'}).click();
    for (const [key,items] of Object.entries(lesson.activities)) {
      const deck=page.locator('.card').filter({has:page.getByRole('heading',{name:key,exact:true})});
      await deck.getByRole('button',{name:'抽一張 🎴'}).click();
      expect(items).toContain(await deck.locator('.big').textContent());
    }

    await nav.getByRole('link',{name:'課堂小測驗'}).click();
    await expect(page.locator('details.card')).toHaveCount(lesson.quiz.length);

    await nav.getByRole('link',{name:'課堂任務'}).click();
    const missionTitles = ['🏥 小小中文診所','🎪 遊戲嘉年華','🏘️ 我的鄰居小地圖','🎎 文化週小小策展人','🎡 遊樂園小導遊','🎂 生日卡片工作坊'];
    await expect(page.getByRole('heading',{name:missionTitles[lessons.indexOf(lesson)]})).toBeVisible();

    await nav.getByRole('link',{name:'課文閱讀'}).click();
    await expect(nav.getByRole('link',{name:'課文閱讀'})).toHaveAttribute('aria-current','page');
    await expect(page.locator('.reading')).toHaveCount(lesson.lines.length);
    await expect(page.locator('.bopo').first()).toBeVisible();

    await nav.getByRole('link',{name:'句子遊戲'}).click();
    await expect(page.getByRole('article',{name:'句子重組遊戲'})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
    await nav.getByRole('link',{name:'← 所有課程'}).click();
    await expect(page.getByRole('heading',{level:1})).toContainText('小光頭');
    const course = page.getByRole('article').filter({has:page.getByRole('heading',{name:lesson.title,exact:true})});
    await expect(course).toContainText(`第 ${lesson.lesson} 課 · 3 堂`);
  });

  test(`${lesson.id} sentence game checks right and wrong orders`,async({page})=>{
    const puzzles=sentencePuzzles(lesson);
    await page.goto(`#/lessons/${lesson.id}?section=sentences`);
    const game=page.getByRole('article',{name:'句子重組遊戲'});
    const pieces=game.getByRole('group',{name:'可選片語'});
    await expect(game.getByRole('heading')).toContainText(`第 1／${puzzles.length} 題`);

    const [first]=puzzles;
    for (const piece of [...first.pieces].reverse()) await pieces.getByRole('button',{name:piece,exact:true}).click();
    await expect(game.getByRole('status')).toContainText(`❌ 再試一次。正確答案：${first.text}`);
    await game.getByRole('button',{name:'重新排列'}).click();
    await expect(game.getByRole('status')).toHaveText('');
    for (const piece of first.pieces) {
      const button=pieces.getByRole('button',{name:piece,exact:true});
      await button.focus();await page.keyboard.press('Enter');
      await expect(button).toBeDisabled();
    }

    await expect(game.getByTestId('sentence-answer')).toHaveText(first.text);
    await expect(game.getByRole('status')).toHaveText('✅ 答對了！');

    await game.getByRole('button',{name:'下一題 →'}).click();
    await expect(game.getByRole('heading')).toContainText(`第 2／${puzzles.length} 題`);
    await expect(game.getByRole('status')).toHaveText('');
    await expect(pieces.getByRole('button')).toHaveCount(puzzles[1].pieces.length);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
    await page.screenshot({path:`test-results/classroom-sentences-${lesson.id}-${test.info().project.name}.png`,fullPage:true});
  });
}

test('main-side section URLs keep reading, cards and assessments working', async ({page}) => {
  await page.goto('#/lessons/lesson-07?section=reading');
  await expect(page.locator('.reading')).toHaveCount(8);
  await expect(page.getByRole('link', {name:'課文閱讀', exact:true})).toHaveAttribute('aria-current', 'page');
  await page.goto('#/lessons/lesson-07?section=games');
  await expect(page.getByRole('button', {name:'抽一張 🎴'})).toHaveCount(5);
  await page.goto('#/lessons/lesson-07?section=assessment');
  await expect(page.locator('details.card')).toHaveCount(lessons[0].quiz.length);
});

test('random decks retain instructions and do not repeat the same card consecutively', async ({page}) => {
  await page.addInitScript(() => {Math.random = () => 0;});
  await page.goto('#/lessons/lesson-07?section=cards');
  for (const [key, items] of Object.entries(lessons[0].activities)) {
    const deck = page.locator('.card').filter({has:page.getByRole('heading',{name:key,exact:true})});
    await expect(deck).toContainText('先抽牌，再用中文說一句完整的話。');
    await deck.getByRole('button').click();
    await expect(deck.locator('.big')).toHaveText(items[0]);
    await deck.getByRole('button').click();
    await expect(deck.locator('.big')).toHaveText(items[1]);
  }
});
