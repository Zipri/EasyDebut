"""Run after npm run preview. Requires Playwright and Chromium."""
import json
import os
import re
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright, expect

URL = Path("dist/web/index.html").resolve().as_uri()
LINES = json.loads(subprocess.check_output([
    "node", "--import", "tsx", "-e",
    """const {lessons}=require('./src/lesson');
    console.log(JSON.stringify(Object.fromEntries(lessons.map(l=>[l.id,l.moves.map(m=>m.from+m.to)]))))"""
]))


def session(browser, width=360, height=760, seed=None):
    p = browser.new_page(viewport=dict(width=width, height=height),
                         has_touch=True, timezone_id="Europe/Moscow")
    p.set_default_timeout(5000)
    p.on("pageerror", lambda e: errors.append(str(e)))
    if seed:
        p.add_init_script("""if(!localStorage.length)
            localStorage.setItem("easydebut.v1",JSON.stringify(%s));""" % json.dumps(seed))
    p.goto(URL)
    expect(p.get_by_text("Дебюты", exact=True)).to_be_visible()
    return p


def tap(text):
    p.get_by_text(text, exact=True).first.tap()


def button(label):
    p.get_by_label(label, exact=True).first.tap()


def navigate(section):
    button("Открыть меню")
    button(section)


def swipe(x1, y1, x2, y2):
    client = p.context.new_cdp_session(p)
    for i in range(10):
        client.send("Input.dispatchTouchEvent", {
            "type": "touchMove" if i else "touchStart",
            "touchPoints": [{"x": x1+(x2-x1)*i/9, "y": y1+(y2-y1)*i/9}]
        })
        p.wait_for_timeout(18)
    client.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    client.detach()
    p.wait_for_timeout(380)


def board():
    return p.locator('svg[viewBox="0 0 400 400"]').first


def move(uci, side, drag=False, rapid=False):
    a = board().bounding_box()

    def xy(s):
        x, y = ord(s[0])-96.5, 8.5-int(s[1])
        if side == "b":
            x, y = 8-x, 8-y
        return a["x"]+x*a["width"]/8, a["y"]+y*a["height"]/8

    if drag:
        p.mouse.move(*xy(uci[:2]))
        p.mouse.down()
        p.mouse.move(*xy(uci[2:]), steps=10)
        p.mouse.up()
    else:
        p.touchscreen.tap(*xy(uci[:2]))
        p.touchscreen.tap(*xy(uci[2:]))
    if rapid:
        p.touchscreen.tap(*xy(uci[2:]))
    p.wait_for_timeout(500)


def play_black():
    p.wait_for_timeout(420)
    for m in LINES["italian"][1::2]:
        move(m, "b")


def choose_file(path):
    with p.expect_file_chooser() as picker:
        tap("Загрузить из JSON")
    picker.value.set_files(path)


errors = []
with sync_playwright() as pw, TemporaryDirectory() as tmp:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                 args=["--no-sandbox", "--disable-gpu"])
    mastered = {k+"w": True for k in ("italian", "italian-knights", "italian-evans")}
    p = session(browser, seed=dict(study=mastered, perfect=mastered,
                                    counts={k: 2 for k in mastered}, theme=dict(speed=200)))
    assert not p.evaluate('localStorage.getItem("easydebut.v1")')
    tap("Чёрные")
    tap("Итальянская партия")
    tap("Тихая игра · с c3")
    play_black()
    tap("Тренировать")
    play_black()
    tap("Скрыть")
    tap("Показать результат")
    tap("Далее")
    expect(p.get_by_text("Защита двух коней", exact=True)).to_be_visible()
    expect(p.get_by_text("На ход назад")).to_be_visible()
    button("К вариантам")
    button("Настройки")
    tap("Случайный режим")
    expect(p.get_by_text("Сложность варианта", exact=True)).to_have_count(1)
    expect(p.get_by_text("Все варианты", exact=True)).to_have_count(1)
    button("Назад")
    tap("Резервная копия")
    file = Path(tmp)/"progress.json"
    with p.expect_download() as download:
        tap("Сохранить в JSON")
    download.value.save_as(file)
    copy = json.loads(file.read_text())
    assert copy["progress"]["counts"]["italianb"] == 2
    assert len(copy["progress"]["log"]) == 2
    bad = Path(tmp)/"bad.json"
    bad.write_text('{"format": "EasyDebut", "version": 999}')
    choose_file(bad)
    expect(p.get_by_text("Не удалось открыть копию", exact=False)).to_be_visible()
    choose_file(file)
    tap("Отмена")
    choose_file(file)
    tap("Заменить прогресс")
    expect(p.get_by_text("Прогресс восстановлен.")).to_be_visible()
    p.reload()
    tap("Итальянская партия")
    tap("Тихая игра · с c3")
    expect(p.get_by_text("Подсказка", exact=True)).to_be_visible()
    p.close()
    print("OK · migration, both colours, completion, backup and restore", flush=True)

    p = session(browser, seed=dict(theme=dict(speed=200)))
    tap("Итальянская партия")
    tap("Тихая игра · с c3")
    move("e2e4", "w", drag=True)
    expect(p.get_by_text("Белые · Ход 2", exact=False)).to_be_visible()
    move("g1f3", "w", rapid=True)
    expect(p.get_by_text("Белые · Ход 3", exact=False)).to_be_visible()
    p.get_by_text("На ход назад").tap()
    expect(p.get_by_text("Белые · Ход 2", exact=False)).to_be_visible()
    for w, h in [(320,568), (412,915), (740,360), (800,1280), (1280,800)]:
        p.set_viewport_size(dict(width=w, height=h))
        p.wait_for_timeout(300)
        rect = board().bounding_box()
        assert 0 <= rect["x"] and rect["width"]+rect["x"] <= w+1, rect
        assert rect["width"] >= 220 and rect["height"] == rect["width"], rect
        expect(p.get_by_text("Белые · Ход 2", exact=False)).to_be_visible()
    p.close()
    print("OK · drag, taps, undo, rotation and tablet sizes", flush=True)
    # Move the local calendar over midnight while mounted. AppState on the
    # preview listens for visibility changes, just like foregrounding on Android.
    p = browser.new_page(viewport=dict(width=320, height=568), has_touch=True,
                         timezone_id="Europe/Moscow")
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.clock.install(time="2026-12-22T23:59:50+03:00")
    p.add_init_script('localStorage.setItem("easydebut.v1",JSON.stringify({days:["2026-12-22"]}))')
    p.goto(URL)
    expect(p.get_by_text("Сегодня уже занимался")).to_be_visible()
    p.clock.fast_forward(12000)
    expect(p.get_by_text("Заверши один вариант сегодня")).to_be_visible()
    p.evaluate("""() => {
        Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});
        document.dispatchEvent(new Event('visibilitychange'));
    }""")
    p.clock.set_system_time("2026-12-24T11:00:00+03:00")
    p.evaluate("""() => {
        Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});
        document.dispatchEvent(new Event('visibilitychange'));
    }""")
    expect(p.get_by_text("Начни серию")).to_be_visible()
    navigate("Настройки")
    tap("Резервная копия")
    # Simulate enlarged text without changing chess coordinates.
    p.evaluate("""() => document.querySelectorAll('div[dir=auto]').forEach(el => {
        const s=getComputedStyle(el);
        el.style.fontSize=parseFloat(s.fontSize)*1.3+'px';
        el.style.lineHeight='1.3';
    })""")
    for title in ["Резервная копия","Сохранить в JSON","Загрузить из JSON"]:
        rect = p.get_by_text(title,exact=True).first.bounding_box()
        assert 0 <= rect["x"] and rect["x"]+rect["width"] <= 321, rect
    p.close()
    print("OK · midnight, foreground refresh, enlarged text", flush=True)
    p = session(browser, seed=dict(theme=dict(speed=200)))
    navigate("Дебютные ловушки")
    expect(p.get_by_text("Белые",exact=True)).to_have_count(0)
    p.screenshot(path="/tmp/list.png")
    tap("Детский мат")
    expect(p.get_by_text("Ты играешь за чёрных")).to_be_visible()
    move("g8f6","b")
    expect(p.get_by_text("Ловушка сработала!")).to_be_visible()
    p.screenshot(path="/tmp/fail.png")
    tap("Скрыть")
    tap("Показать результат")
    tap("Ещё раз")
    move("g7g6","b",drag=True)
    expect(p.get_by_text("Угроза вернулась",exact=False)).to_be_visible()
    move("g8f6","b")
    expect(p.get_by_text("Ловушка обезврежена!")).to_be_visible()
    tap("Изучить атаку")
    for uci in LINES["trap-school-w"][::2]:
        move(uci,"w")
    expect(p.get_by_text("Атака изучена!")).to_be_visible()
    tap("Тренировать")
    for uci in LINES["trap-school-w"][::2]:
        move(uci,"w")
    expect(p.get_by_text("Ловушка сработала!")).to_be_visible()
    expect(p.get_by_text("Варианты",exact=True)).to_have_count(0)
    tap("Ловушки")
    p.reload()
    navigate("Дебютные ловушки")
    tap("Детский мат")
    expect(p.get_by_label("Атака изучена и отработана")).to_be_visible()
    expect(p.get_by_text("Защита · Чёрные")).to_be_visible()
    p.screenshot(path="/tmp/choice.png")
    button("К ловушкам")
    tap("Ловушка «Слон»")
    expect(p.get_by_text("Ты играешь за белых")).to_be_visible()
    tap("Перейти к изучению")
    expect(p.get_by_text("Атака · Чёрные")).to_be_visible()
    button("К ловушкам")
    tap("Случайная ловушка")
    expect(p.get_by_text("Не попадись", exact=True)).to_be_visible()
    expect(p.get_by_text("Детский мат", exact=True)).to_have_count(0)
    p.close()
    print("OK · trap defense, replay, role progress, random challenge", flush=True)

    p = session(browser, seed=dict(theme=dict(speed=200)))
    bottom = p.get_by_text("Индийская защита", exact=True).first
    bottom.scroll_into_view_if_needed()
    p.wait_for_timeout(300)
    expect(p.get_by_label("Открыть меню", exact=True)).to_be_in_viewport()
    y = bottom.bounding_box()["y"]
    tap("Индийская защита")
    button("История дебюта")
    button("К дебютам")
    p.wait_for_timeout(500)
    after = p.get_by_text("Индийская защита", exact=True).first.bounding_box()["y"]
    assert abs(after - y) < 5
    button("Поиск")
    def query(text):
        p.get_by_label("Поисковый запрос").fill(text)
    query("тихая игра четыре коня")
    expect(p.get_by_text("Тихая игра · четыре коня", exact=True)).to_be_visible()
    query("Лондон")
    tap("Против Лондонской системы")
    expect(p.get_by_text("За чёрных")).to_be_visible()
    tap("Подрыв центра")
    expect(p.get_by_text("Чёрные · Ход 1")).to_be_visible()
    button("К вариантам")
    button("К дебютам")
    expect(p.get_by_label("Поисковый запрос")).to_have_value("Лондон")
    query("Мат Легаля")
    tap("Мат Легаля")
    expect(p.get_by_text("Не попадись")).to_be_visible()
    button("К ловушкам")
    query("разменный славян")
    tap("Разменный вариант")
    expect(p.get_by_text("Белые · Ход 1")).to_be_visible()
    move("d2d4", "w")
    move("c2c4", "w")
    move("c4d5", "w")
    expect(p.get_by_label("Ты взял · пешка", exact=False)).to_be_visible()
    expect(p.get_by_label("Соперник взял · пешка", exact=False)).to_be_visible()
    tap("← На ход назад")
    expect(p.get_by_label("Ты взял · нет взятий", exact=False)).to_be_visible()
    button("К вариантам")
    query("d4 Nf6")
    expect(p.get_by_text("Индийская защита", exact=True).first).to_be_visible()
    button("Закрыть поиск")
    navigate("Настройки")
    tap("Доска")
    tap("Скрыть")
    button("Назад")
    button("Назад")
    tap("Итальянская партия")
    button("История дебюта")
    tap("Тихая игра · с c3")
    expect(p.get_by_text("Ты взял", exact=True)).to_have_count(0)
    p.close()
    print("OK · scroll restoration, global search, automatic side, captures, undo", flush=True)

    def hold(title):
        box = p.get_by_text(title, exact=True).first
        box.scroll_into_view_if_needed()
        rect = box.bounding_box()
        client = p.context.new_cdp_session(p)
        client.send("Input.dispatchTouchEvent", {
            "type": "touchStart", "touchPoints": [{"x": rect["x"] + 10, "y": rect["y"] + 10}]
        })
        p.wait_for_timeout(800)
        client.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        client.detach()
        p.wait_for_timeout(300)

    keys = [key + "w" for key in ["italian", "italian-knights", "italian-evans",
                                   "four", "scotch", "london"]] + ["italianb"]
    p = session(browser, seed={"counts": {k: 1 for k in keys}, "theme": {"speed": 200}})
    button("Статистика занятий")
    expect(p.get_by_text("Всего занятий", exact=True)).to_be_visible()
    button("Назад")
    navigate("Повторение")
    tap("Начать")
    expect(p.get_by_text("1 из 3 · Белые · Ход 1")).to_be_visible()
    button("К занятию")
    button("За подход · 1")
    tap("Начать")
    expect(p.get_by_text("1 из 1 · Белые · Ход 1")).to_be_visible()
    for m in LINES["italian"][::2]:
        move(m, "w")
    tap("Завершить")
    expect(p.get_by_text("Ещё один подход")).to_be_visible()
    button("К дебютам")
    hold("Итальянская партия")
    tap("В избранное")
    def check_frame(title):
        card = p.get_by_text(title, exact=True).first.locator('xpath=ancestor::*[@role="button"][1]')
        expect(card).to_have_css("border-top-color", "rgb(231, 197, 94)")
    check_frame("Итальянская партия")
    hold("Итальянская партия")
    tap("Сбросить прогресс")
    tap("Отмена")
    tap("Итальянская партия")
    button("История дебюта")
    portrait = p.get_by_role("img", name="Страница рукописи", exact=False)
    expect(portrait).to_be_visible()
    assert portrait.bounding_box()["width"] >= 190
    button("История дебюта")
    hold("Тихая игра · с c3")
    tap("В избранное")
    button("К дебютам")
    navigate("Избранное")
    expect(p.get_by_text("Найдено · 2")).to_be_visible()
    p.reload()
    navigate("Избранное")
    check_frame("Тихая игра · с c3")
    hold("Тихая игра · с c3")
    tap("Сбросить прогресс")
    tap("Да, сбросить")
    tap("Тихая игра · с c3")
    expect(p.get_by_text("← На ход назад", exact=True)).to_have_count(1)
    button("К вариантам")
    button("Закрыть поиск")
    navigate("Нотация")
    for number in range(5):
        tap("Разобрать ход")
        match = re.search(r"с ([a-h][1-8]).*? на ([a-h][1-8])", p.locator("body").inner_text())
        assert match
        move("".join(match.groups()), "w")
        tap("Следующий ход" if number < 4 else "Завершить")
    p.close()
    print("OK · short reviews, favorites, reset, history, notation", flush=True)
    p = session(browser, width=354, height=767)
    search = p.get_by_role("button", name="Поиск", exact=True)
    expect(search).to_be_in_viewport()
    rect = search.bounding_box()
    assert rect["x"] > 275 and rect["y"] < 65
    for label in ["Настройки", "Дебютные ловушки", "Нотация", "Избранное", "Случайный дебют"]:
        expect(p.get_by_label(label, exact=True)).to_have_count(0)
    swipe(310, 510, 61, 514)
    expect(p.get_by_label("Избранное", exact=True)).to_be_visible()
    swipe(269, 291, 54, 291)
    expect(p.get_by_label("Избранное", exact=True)).to_have_count(0)
    swipe(14, 360, 243, 362)
    button("Трудные позиции")
    expect(p.get_by_text("Пока здесь пусто.", exact=False)).to_be_visible()
    button("К дебютам")
    navigate("Повторение")
    expect(p.get_by_text("На сегодня всё.", exact=False)).to_be_visible()
    button("К дебютам")
    navigate("Случайный дебют")
    tap("Изменить фильтры")
    tap("Все варианты")
    button("Назад")
    tap("Сыграть случайный дебют")
    button("К занятию")
    button("К дебютам")
    navigate("Статистика")
    expect(p.get_by_text("Всего занятий", exact=True)).to_be_visible()
    button("Назад")
    swipe(185, 660, 195, 295)
    expect(p.get_by_label("Избранное", exact=True)).to_have_count(0)
    p.close()
    print("OK · drawer, swipes, isolated pages and random filters", flush=True)
    browser.close()
    assert not errors, errors
