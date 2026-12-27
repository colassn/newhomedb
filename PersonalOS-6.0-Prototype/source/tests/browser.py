"""Exercise only the portable preview in an ephemeral context on localhost."""
import functools
import os
import re
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
FILE = ROOT / 'PersonalOS-6.0.html'
KEY = 'psos.sandbox.six.04x05.v1'


class Quiet(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path != '/' + ROOT.name + '/' + FILE.name:
            return self.send_error(404)
        return super().do_GET()

    def log_message(self, *args):
        pass


def run(pw, url, origin):
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None)
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, locale='zh-HK',
                              timezone_id='Asia/Hong_Kong', is_mobile=True, has_touch=True,
                              reduced_motion='reduce', service_workers='block')
    ctx.set_default_timeout(3200)
    errors, external, passed = [], [], []
    def route(r):
        if r.request.url.startswith((origin + '/', 'file:', 'data:')):
            return r.continue_()
        external.append(r.request.url.split('?')[0])
        r.abort()

    ctx.route('**/*', route)
    def page(where=url):
        p = ctx.new_page()
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        p.goto(where)
        return p

    p = page()
    dialog = p.locator('dialog')
    def ok(text):
        assert not errors, errors
        passed.append(text)
        print('PASS', len(passed), text, flush=True)

    def view(w, h):
        p.set_viewport_size({'width': w, 'height': h})
        p.wait_for_timeout(60)

    def button(name, container=None):
        return (container or p).get_by_role('button', name=name, exact=isinstance(name, str))

    def click(name, container=None):
        button(name, container).first.click()
        p.wait_for_timeout(70)

    def sheet(name):
        click(name, dialog)

    def fill(label, text):
        dialog.get_by_label(label, exact=True).fill(text)

    def amount(n):
        fill('金額', str(n))

    def data(tab=None):
        return (tab or p).evaluate('k=>JSON.parse(localStorage.getItem(k))', KEY)

    def cash():
        return sum(sum(x * y for x, y in zip(b['q'], [100000, 50000, 10000, 5000, 2000,
                                                       1000, 1000, 500, 200, 100, 50, 20, 10]))
                   for b in data()['boxes'])

    def back():
        p.evaluate('history.back()')
        p.wait_for_timeout(130)

    def fit():
        main = p.locator('main')
        sizes = main.evaluate('e=>[e.scrollHeight-e.clientHeight, e.scrollWidth-e.clientWidth]')
        assert max(sizes) <= 1, (p.viewport_size, sizes)
        assert main.locator('.quick-bar').bounding_box()['width'] > 240

    def reset():
        click('更多')
        click('重設示範資料')
        sheet('確認重設')
        click('首頁')

    def check_footer():
        sheet_box = dialog.locator('.sheet-frame').bounding_box()
        box = dialog.locator('footer .primary').bounding_box()
        assert sheet_box['y'] >= -1 and box['y']+box['height'] <= p.viewport_size['height']+1, (sheet_box, box)
        assert dialog.locator('.sheet-content').evaluate('e=>e.scrollWidth<=e.clientWidth+1')

    print('Chromium', browser.version)
    for w, h in [(320, 700), (360, 800), (390, 844), (412, 915), (768, 1024), (1024, 768), (1366, 768)]:
        view(w, h)
        fit()
        assert p.locator('.today').bounding_box()['y'] < h
        assert p.locator('.today').evaluate('e=>e.getBoundingClientRect().bottom<=document.querySelector(".quick-wrap").getBoundingClientRect().top+1')
        assert p.locator('.home-page button:visible').evaluate_all('els=>els.every(e=>e.offsetHeight>=44 && e.offsetWidth>=44)')
    ok('七種尺寸的預設首頁不需捲動，主要按鍵至少 44 × 44')
    view(390, 844)
    for nav in ['首頁', '財務', '備忘', '更多']:
        click(nav)
        for mode, name in [('支出', '金額'), ('寫備忘', '備忘內容')]:
            click('快速新增')
            sheet(mode)
            assert dialog.get_by_label(name, exact=True).evaluate("e=>e===document.activeElement")
            sheet('關閉')
        assert p.locator('.nav button[aria-current]').inner_text().strip() == nav
    ok('四個分頁各兩步開始支出或備忘，關閉後回原分頁')
    click('首頁')
    click('隱藏金額')
    assert all(s not in p.locator('main').inner_text() for s in ['4,200.00', '320.00', '14 張', '380.00', '1,200.00'])
    click('全站搜尋')
    assert '320.00' not in dialog.inner_text()
    sheet('關閉')
    click('顯示金額')
    ok('首頁金額和現金張數遮罩、搜尋結果遮罩')
    initial = data()
    click('記現金')
    for n, reason in [(0, '正數'), ('1.01', '最小單位'), (1300, '餘額不足'), (30, '面額無法')]:
        amount(n)
        sheet('核對支出')
        assert reason in dialog.get_by_role('alert').inner_text()
    amount(100)
    sheet('核對支出')
    assert '1,100.00' in dialog.inner_text()
    back()
    assert dialog.get_by_label('金額').input_value() == '100'
    back()
    sheet('繼續編輯')
    assert dialog.get_by_label('金額').input_value() == '100'
    sheet('關閉')
    sheet('放棄輸入')
    assert initial == data()
    ok('餘額不足、面額不足、返回保留輸入與取消不寫入')
    click('記現金')
    sheet('$100')
    sheet('核對支出')
    assert '$100 紙幣 × 1' in dialog.inner_text()
    button('確認支出', dialog).evaluate('e=>{e.click();e.click()}')
    p.wait_for_timeout(125)
    assert cash() == 410000 and len(data()['logs']) == len(initial['logs'])+1
    assert data()['boxes'][0]['q'][2] == 9
    p.reload()
    assert cash() == 410000 and '4,100.00' in p.locator('.hero').inner_text()
    ok('連按兩次僅一筆百元支出，重新載入維持 4,100')
    click(re.compile('林子晴'))
    click('收這一筆')
    assert dialog.locator('select').input_value() == '林子晴'
    amount(121)
    sheet('核對收款')
    assert '不能超過' in dialog.inner_text()
    amount(50)
    sheet('核對收款')
    assert '午餐代付' in dialog.inner_text() and '270.00' in dialog.inner_text()
    sheet('確認收款')
    assert data()['loans'][0]['paid'] == 5000 and data()['loans'][1]['paid'] == 0
    assert data()['logs'][0]['parts'] == [{'id':'one','amount':5000}]
    assert cash() == 410000 and '70.00' in p.locator('.loanline').first.inner_text()
    click('返回')
    assert '330.00' in p.locator('.owes').inner_text()
    ok('指定一筆收回 50，該筆剩 70，總待收 330，現金不動')
    click('記借款')
    fill('借給誰', '原型測試')
    amount('25.35')
    fill('事由（選填）','兩次歸還')
    sheet('核對借出')
    sheet('確認借出')
    click('全站搜尋')
    dialog.locator('input').fill('原型測試')
    sheet(re.compile('原型測試'))
    click('新增借出')
    amount(100)
    sheet('核對借出')
    sheet('確認借出')
    click('登記收款')
    amount('100')
    sheet('核對收款')
    assert '25.35' in dialog.inner_text()
    sheet('確認收款')
    assert [x['amount'] for x in data()['logs'][0]['parts']] == [2535, 7465]
    assert cash() == 410000
    click('返回')
    ok('新增往來人物、從搜尋開啟、同人兩筆依序收款')
    click('首頁')
    click('記現金')
    sheet('轉移')
    amount(50)
    sheet('核對轉移')
    sheet('確認轉移')
    assert cash() == 410000 and data()['boxes'][0]['q'][3] == 3 and data()['boxes'][1]['q'][3] == 3
    click(re.compile('家用保管箱'))
    assert p.locator('.denoms > div').count() == 13
    click('盤點')
    assert dialog.locator('select').input_value() == 'home'
    sheet('減少$10 紙幣')
    sheet('增加$10 硬幣')
    sheet('核對盤點')
    sheet('確認盤點')
    assert cash() == 410000 and data()['boxes'][1]['q'][5:7]==[1, 3]
    click('收入')
    sheet('自行選擇紙幣與硬幣')
    sheet('增加五毫')
    sheet('核對收入')
    sheet('確認收入')
    assert cash() == 410050
    click('財務')
    click('現金')
    click('新增保管箱')
    fill('名稱','新箱')
    sheet('建立保管箱')
    assert len(data()['boxes'])==3 and cash()==410050
    ok('轉移、13 種面額、同額盤點、手動五毫收入及新增空箱')
    click('首頁')
    click('寫備忘')
    fill('備忘內容','買電池')
    sheet('關閉')
    click(re.compile('補充 3D'))
    fill('備忘內容','補充 3D 列印線材與工具')
    sheet('關閉')
    p.reload()
    click('寫備忘')
    assert dialog.get_by_label('備忘內容').input_value()=='買電池'
    fill('分類（選填）','家裡')
    sheet('置頂這則備忘')
    sheet('儲存備忘')
    click('備忘')
    click(re.compile('繼續編輯草稿'))
    assert '與工具' in dialog.locator('textarea').input_value()
    sheet('儲存備忘')
    click('置頂', p.locator('.seg'))
    assert '買電池' in p.locator('.notes').inner_text()
    assert not p.evaluate("k=>localStorage.getItem(k+'.draft')",KEY)
    ok('新備忘與編輯草稿獨立保留、重開、分類與置頂')
    click('首頁')
    view(844,390)
    click('展示模式')
    fit()
    assert p.locator('.display-work').bounding_box()['width'] > 420
    t=p.locator('.time').inner_text()
    p.wait_for_timeout(1120)
    assert p.locator('.time').inner_text()!=t
    click('遮住私人資料')
    assert '買電池' not in p.locator('main').inner_text()
    click('顯示資料')
    p.get_by_role('checkbox',name='完成買電池').click()
    click('記現金')
    check_footer()
    sheet('關閉')
    click('退出展示')
    view(390,844)
    click('備忘')
    click('已完成')
    p.get_by_role('checkbox',name='還原買電池').click()
    assert not data()['notes'][0]['done']
    click('全部')
    click(re.compile('買電池'))
    sheet('移除備忘')
    sheet('取消')
    sheet('移除備忘')
    sheet('確認移除')
    assert all(n['text']!='買電池' for n in data()['notes'])
    ok('橫向單屏、秒鐘、遮罩、展示中完成待辦、還原與刪除確認')
    click('更多')
    click(re.compile('物品管理'))
    click('新增物品')
    fill('物品名稱','紙膠帶')
    fill('存放位置','抽屜 A')
    fill('總數量','1')
    sheet('儲存物品')
    click('取用')
    assert data()['items'][0]['out']==1 and button('取用').first.is_disabled()
    click('歸位')
    assert data()['items'][0]['out']==0
    click('紙膠帶')
    fill('存放位置','抽屜 B')
    sheet('儲存物品')
    p.locator('.find input').fill('抽屜 B')
    assert p.locator('.stock').count()==1
    click('返回')
    click('近期活動')
    click('物品')
    assert '抽屜 B' in p.locator('.logrow').first.inner_text()
    ok('物品新增、取用上限、歸位、改位置、搜尋和活動篩選')
    click('首頁')
    click('記現金')
    amount(500)
    view(390,420)
    check_footer()
    assert dialog.get_by_label('金額').bounding_box()['y'] < 320
    view(768,1024)
    view(1024,768)
    assert dialog.get_by_label('金額').input_value()=='500'
    check_footer()
    sheet('核對支出')
    view(390,420)
    check_footer()
    p.keyboard.press('Escape')
    p.wait_for_timeout(100)
    assert dialog.get_by_label('金額').input_value()=='500'
    sheet('關閉')
    sheet('放棄輸入')
    view(390,844)
    p.keyboard.press('Control+k')
    sheet('關閉')
    ok('縮短可用高度、平板轉向、保留輸入與 Esc 返回、鍵盤搜尋')
    click('更多')
    before=data()
    click('重設示範資料')
    sheet('取消')
    assert data()==before
    reset()
    assert cash()==420000 and len(data()['logs'])==5 and len(data()['boxes'])==2
    assert data()['rev']>before['rev']
    ok('重設需確認，只還原這份示範')
    click('記現金')
    amount(100)
    sheet('核對支出')
    other=page()
    button('寫備忘',other).click()
    other.get_by_label('備忘內容').fill('另一分頁的變更')
    button('儲存備忘',other).click()
    p.wait_for_timeout(110)
    sheet('確認支出')
    assert '其他分頁' in p.locator('main').inner_text() and '另一分頁' in dialog.inner_text()
    assert cash()==420000 and data()['notes'][0]['text']=='另一分頁的變更'
    other.close()
    p.reload()
    ok('先後寫入時，過期分頁不覆蓋另一分頁')
    p.evaluate("k=>localStorage.setItem(k,'damaged')",KEY)
    p.reload()
    assert p.get_by_text('無法讀取示範資料').is_visible()
    assert p.evaluate('k=>localStorage.getItem(k)',KEY)=='damaged'
    click('重設這份示範')
    click('確認重設')
    assert cash()==420000
    ok('儲存內容異常時保留原始值，經確認才能重設')
    p.evaluate("""k=>{
        const d=JSON.parse(localStorage.getItem(k))
        d.loans=[];d.logs=[];d.items=[];d.notes=[]
        d.boxes.forEach(b=>b.q=b.q.map(()=>0))
        localStorage.setItem(k,JSON.stringify(d))
    }""",KEY)
    p.reload()
    assert '所有借款都已收回' in p.locator('main').inner_text() and cash()==0
    click('快速新增')
    assert button('收款',dialog).is_disabled()
    sheet('關閉')
    click('備忘')
    assert '沒有符合' in p.locator('.empty').inner_text()
    reset()
    ok('空帳簿、待辦與空庫存')
    view(320,700)
    p.emulate_media(color_scheme='dark')
    p.evaluate("""k=>{
        const d=JSON.parse(localStorage.getItem(k))
        d.boxes[0].q[0]=99999;d.boxes[0].name='極長名稱保管箱'.repeat(3)
        d.loans[0].sum=999999999;d.loans[0].who='極長人物名稱'.repeat(4)
        d.notes[0].text='很長的待辦'.repeat(22)
        d.notes.push(...Array.from({length:100},(_,i)=>({...d.notes[1],id:'stress'+i})))
        localStorage.setItem(k,JSON.stringify(d))
    }""",KEY)
    p.reload()
    for size in [16,18.4,20.8]:
        p.evaluate("s=>document.documentElement.style.fontSize=s+'px'",size)
        p.wait_for_timeout(60)
        assert p.locator('.overview .money,.hero .money').evaluate_all('els=>els.every(e=>e.getBoundingClientRect().right<=innerWidth && e.getBoundingClientRect().left>=0 && e.scrollWidth<=e.clientWidth+1)'),size
        click('寫備忘')
        check_footer()
        sheet('關閉')
    click('備忘')
    assert p.locator('.page .note-row').count()==103
    p.emulate_media(color_scheme='light')
    view(390,844)
    p.reload()
    ok('長名稱、大額、103 則備忘與 100/115/130% 字級，深色系統偏好下保持亮色')
    ram=ctx.new_page()
    ram.add_init_script("""Object.defineProperty(window, 'localStorage', {get(){throw new Error('blocked')}})""")
    ram.goto(url)
    assert '無法暫存' in ram.locator('main').inner_text()
    button('寫備忘',ram).click()
    ram.get_by_label('備忘內容').fill('僅本次')
    button('儲存備忘',ram).click()
    assert '僅本次' in ram.locator('.today').inner_text()
    ram.reload()
    assert '僅本次' not in ram.locator('.today').inner_text()
    ram.close()
    ok('本機儲存被禁用時明示僅本次有效')
    standalone=page(FILE.as_uri())
    button('記現金',standalone).click()
    button('$100',standalone).click()
    button('核對支出',standalone).click()
    button('確認支出',standalone).click()
    assert '4,100.00' in standalone.locator('.hero').inner_text()
    assert not external,external
    ok('解壓後直接開啟可完成百元支出，整套測試沒有外部請求')
    browser.close()


if __name__ == '__main__':
    handler = functools.partial(Quiet, directory=str(ROOT.parent))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
        host = f'http://127.0.0.1:{server.server_port}'
        threading.Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as playwright:
                run(playwright,host+'/'+ROOT.name+'/'+FILE.name,host)
        finally:
            server.shutdown()
