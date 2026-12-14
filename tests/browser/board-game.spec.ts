import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {validateLesson} from '../../src/schema';

const lesson8=validateLesson(JSON.parse(readFileSync('content/lessons/lesson-08.json','utf8')));

// Student-facing explanation, turn and status text must be annotated; team names and teacher controls are excluded.
async function expectStudentChineseAnnotated(game:import('@playwright/test').Locator) {
  const bare=await game.evaluate(root=>{
    const han=/\p{Script=Han}/u;
    const blocks=[...root.querySelectorAll(':scope > .sentence, .game-safety, .board-turn, .board-status, .board-task > .sentence, .board-spaces .sentence')];
    if(blocks.length<2)return ['missing student blocks'];
    return blocks.flatMap(block=>{
      const found:string[]=[];
      for(const glyph of block.querySelectorAll('.glyph')) {
        if(han.test(glyph.querySelector('.hanzi')?.textContent??'')&&!glyph.querySelector('.bopo'))found.push(glyph.textContent!);
      }
      const walker=document.createTreeWalker(block,NodeFilter.SHOW_TEXT);
      for(let node=walker.nextNode();node;node=walker.nextNode()) {
        if(node.parentElement?.closest('.glyph,strong'))continue;
        if(han.test(node.textContent??''))found.push(node.textContent!);
      }
      return found;
    });
  });
  expect(bare).toEqual([]);
}

test.beforeEach(async({page})=>{
  await page.addInitScript(()=>{Math.random=()=>.5;});
});

test('board confirms speech before moving, rotates teams, retries, levels and resets',async({page})=>{
  await page.goto('#/lessons/lesson-08');
  await page.getByRole('navigation',{name:'第 8 課目錄'}).getByRole('link',{name:'🎲 遊戲大富翁',exact:true}).click();
  const game=page.getByRole('article',{name:'遊戲大富翁',exact:true});
  await game.getByLabel('第 1 隊名稱', {exact:true}).fill('星星隊');
  await game.getByLabel('第 2 隊名稱', {exact:true}).fill('月亮隊');
  await game.getByRole('button',{name:'開始棋盤遊戲',exact:true}).click();
  const scores=game.getByRole('list',{name:'隊伍分數',exact:true}).locator(':scope > li');
  const die=game.getByRole('button',{name:'🎲 擲骰',exact:true});
  await die.focus();await page.keyboard.press('Enter');
  const task=game.getByRole('region',{name:'本回合任務',exact:true});
  await expect(task).toBeFocused();
  await expect(task.getByRole('heading')).toHaveAccessibleName('骰子 4，第 5 格，勇氣格');
  await expect(task.getByRole('group',{name:'勇氣格',exact:true})).toBeVisible();
  await expect(game.locator('.board-status').getByRole('group',{name:'請說中文。老師說完成了，棋子才可以走。',exact:true})).toBeVisible();
  await expect(task.getByRole('group',{name:'你敢溜滑梯嗎？',exact:true})).toBeVisible();
  await expect(scores.first()).toHaveText('星星隊⭐ 0 · 📍 1');
  await expect(die).toBeDisabled();
  await expect(game.getByLabel('遊戲難度')).toBeDisabled();
  await task.getByRole('button',{name:'老師確認：完成',exact:true}).focus();
  await page.keyboard.press('Enter');
  await expect(scores.first()).toHaveText('星星隊⭐ 1 · 📍 5');
  await expect(game.locator('.board-turn')).toHaveAccessibleName('第 1/3 回合，輪到 月亮隊');
  await expect(game.locator('.board-status')).toContainText('星星隊 · ⭐ +1');
  await expect(game.locator('.board-status').getByRole('group',{name:'說得很好！前進，得到星星！',exact:true})).toBeVisible();
  await expect(task).toHaveCount(0);
  await expect(die).toBeFocused();
  await die.click();
  await task.getByRole('button',{name:'再試一次（留在原地）',exact:true}).click();
  await expect(scores.nth(1)).toHaveText('月亮隊⭐ 0 · 📍 1');
  await expect(game.locator('.board-turn')).toHaveAccessibleName('第 2/3 回合，輪到 星星隊');
  await expect(game.locator('.board-status').getByRole('group',{name:'沒關係，留在原地，下一次再試一次。',exact:true})).toBeVisible();
  await expectStudentChineseAnnotated(game);
  await game.getByLabel('遊戲難度').selectOption('1');
  await die.click();
  await expect(task.getByRole('group',{name:'用昨天才說一句話，再說今天做什麼。',exact:true})).toBeVisible();
  await task.getByRole('button',{name:'老師確認：完成',exact:true}).click();
  await game.getByLabel('遊戲難度').selectOption('2');
  await die.click();
  await expect(task.getByRole('group',{name:'你敢溜滑梯嗎？再說一件你敢做的事。',exact:true})).toBeVisible();
  await task.getByText('老師示例／需要時看提示',{exact:true}).click();
  await expect(task.getByRole('group',{name:'我不敢溜滑梯，因為太高了，但是我敢跳繩。',exact:true})).toBeVisible();
  const geometry=await task.locator('.glyph').evaluateAll(glyphs=>glyphs.map(glyph=>{
    const han=glyph.querySelector('.hanzi')!.getBoundingClientRect();
    const bopo=glyph.querySelector('.bopo-symbols')!.getBoundingClientRect();
    const dot=glyph.querySelector('.neutral')?.getBoundingClientRect();
    return {centred:Math.abs((han.top+han.bottom-bopo.top-bopo.bottom)/2),
      dotCentred:dot?Math.abs((dot.left+dot.right-bopo.left-bopo.right)/2):0,
      inside:!dot||dot.top>=glyph.getBoundingClientRect().top};
  }));
  for(const value of geometry) {expect(value.centred).toBeLessThan(1);expect(value.dotCentred).toBeLessThan(1);expect(value.inside).toBe(true);}
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  await game.screenshot({path:`test-results/lesson-08-board-${test.info().project.name}.png`});
  await task.screenshot({path:`test-results/lesson-08-board-task-${test.info().project.name}.png`});
  await game.getByRole('button',{name:'隱藏注音',exact:true}).click();
  await expect(game.locator('.bopo')).toHaveCount(0);
  await game.getByRole('button',{name:'顯示注音',exact:true}).click();
  await task.getByRole('button',{name:'老師確認：完成',exact:true}).click();
  for(let i=0;i<2;i++) {await die.click();await task.getByRole('button',{name:'老師確認：完成',exact:true}).click();}
  await expect(game.locator('.board-turn')).toHaveAccessibleName('3 回合完成');
  await expect(game.locator('.board-status').getByRole('group',{name:'遊戲完成了！大家一起說中文，都很棒！',exact:true})).toBeVisible();
  await expect(die).toBeDisabled();
  await game.getByRole('button',{name:'重設遊戲',exact:true}).click();
  await expect(scores.first()).toHaveText('星星隊⭐ 0 · 📍 1');
  await expect(game.locator('.board-turn')).toHaveAccessibleName('第 1/3 回合，輪到 星星隊');
  await expect(task).toHaveCount(0);
});

test('challenge space asks teams to compare who stands longer with annotated levels',async({page})=>{
  await page.addInitScript(()=>{Math.random=()=>.2;});
  await page.goto('#/lessons/lesson-08?section=board');
  const game=page.getByRole('article',{name:'遊戲大富翁',exact:true});
  await expectStudentChineseAnnotated(game);
  await game.getByRole('button',{name:'開始棋盤遊戲',exact:true}).click();
  await game.getByRole('button',{name:'🎲 擲骰',exact:true}).click();
  const task=game.getByRole('region',{name:'本回合任務',exact:true});
  await expect(task.getByRole('heading')).toHaveAccessibleName('骰子 2，第 3 格，挑戰格');
  await expect(task.getByRole('group',{name:'跟另一組一起站，看看誰站得久！',exact:true})).toBeVisible();
  await task.getByText('老師示例／需要時看提示',{exact:true}).click();
  await expect(task.getByRole('group',{name:'看看誰站得久！',exact:true})).toBeVisible();
  await expectStudentChineseAnnotated(game);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});

test('configures two to four named teams and rejects duplicates without starting',async({page})=>{
  await page.goto('#/lessons/lesson-08?section=board');
  const game=page.getByRole('article',{name:'遊戲大富翁',exact:true});
  await game.getByLabel('隊伍數量').selectOption('4');
  await game.getByLabel('第 2 隊名稱',{exact:true}).fill('紅隊');
  await game.getByRole('button',{name:'開始棋盤遊戲',exact:true}).click();
  await expect(game.getByRole('alert')).toContainText('隊名不可重複');
  await expect(game.getByRole('button',{name:'🎲 擲骰',exact:true})).toHaveCount(0);
  await game.getByLabel('第 2 隊名稱',{exact:true}).fill('很長但可以換行的月亮星星合作隊伍');
  await game.getByRole('button',{name:'開始棋盤遊戲',exact:true}).click();
  await expect(game.getByRole('list',{name:'隊伍分數'}).locator(':scope > li')).toHaveCount(4);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  await game.getByRole('button',{name:'重新設定隊伍',exact:true}).click();
  await expect(game.getByLabel('隊伍數量')).toHaveValue('4');
  await game.getByLabel('隊伍數量').selectOption('3');
  await game.getByRole('button',{name:'開始棋盤遊戲',exact:true}).click();
  await expect(game.getByRole('list',{name:'隊伍分數'}).locator(':scope > li')).toHaveCount(3);
  await page.goto('#/lessons/lesson-07');
  await expect(page.getByRole('link',{name:'🎲 遊戲大富翁',exact:true})).toHaveCount(0);
  await expect(page.getByRole('navigation',{name:'第 7 課目錄'}).getByRole('link',{name:'🕵️ 誰是神秘病人？',exact:true})).toBeVisible();
});

test('Studio preserves board data through import, edit, reload, preview and export',async({page})=>{
  await page.goto('#/studio');
  await page.getByLabel('匯入 JSON 為新草稿',{exact:true}).setInputFiles({
    name:'lesson-08.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(lesson8))
  });
  await page.getByLabel('課程標題',{exact:true}).fill('第八課棋盤測試');
  await page.reload();
  await page.getByRole('combobox',{name:'預覽模式',exact:true}).selectOption('board');
  const preview=page.getByRole('region',{name:'Classroom 即時預覽'});
  await preview.getByRole('button',{name:'開始棋盤遊戲',exact:true}).click();
  await preview.getByRole('button',{name:'🎲 擲骰',exact:true}).click();
  await expect(preview.getByRole('region',{name:'本回合任務'})).toBeVisible();
  const downloading=page.waitForEvent('download');
  await page.getByRole('button',{name:'下載 JSON',exact:true}).click();
  const path=await (await downloading).path();
  if(!path)throw new Error('Missing exported JSON');
  expect(JSON.parse(readFileSync(path,'utf8')).boardGame).toEqual(lesson8.boardGame);
  await page.getByRole('combobox',{name:'編輯課程',exact:true}).selectOption('source-0');
  await expect(page.getByRole('combobox',{name:'預覽模式',exact:true})).toHaveValue('reading');
  await expect(preview.getByRole('article',{name:'遊戲大富翁',exact:true})).toHaveCount(0);
});
