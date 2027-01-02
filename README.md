# Baseball, Go Riders!

Game is live at:
https://tcidy99.github.io/Baseball-go-Riders/

A 10U baseball web game for the Rough Riders, in a single HTML file. For internal sharing only.

## How to play

- Open `index.html` in a browser. Nothing to install and no server needed.
- To play online, turn on GitHub Pages under Settings → Pages → Deploy from a branch → `main` / root, then open the link it gives you.

The game starts in English. Use the 中文 button at the top to switch to Chinese; the choice is remembered in that browser.

## Modes

- **Quick game**: a random 10U opponent and a full 3-inning game. Pick pitcher or catcher: pitch or catch and field in the top half, bat in the bottom half.
- **Tournament**: USSSA style. Pool games, then seeded Gold / Silver / Bronze single-elimination brackets.
- **Practice**: fielding, catcher, pitcher and batter on their own.

Settings and progress are saved in each player's own browser, so one player's changes don't affect anyone else.

The page loads a font from Google Fonts. Offline, it falls back to a system font and the game still works.

## V58 · 局域网双人比赛

双击 Start-LAN.cmd 会自动打开对战大厅；服务器开着时，主菜单的“局域网”按钮也能直接进入。赛前拖动名单排棒次；开赛前和每局开始前，双方在战术板上拖动名字调整守备。

在可信家庭局域网内使用，不要做公网端口转发。房主需要 Node.js 22 或更新版本，无需 npm install。

1. Windows 双击 Start-LAN.cmd，或在仓库根目录运行 `node lan.cjs`。保持终端打开。若防火墙提示，只允许专用网络。
2. 房主在浏览器打开 http://localhost:8787 ，点「我来当房主」。
3. 第二台设备连同一局域网，打开终端打印的 LAN 地址，看到“房主已准备好”后点击进入。不要在第二台设备输入 localhost。
   双方各选一支队伍（不能相同），查看名单后点「准备好了」。房主先攻。
4. 防守方选择投手，在投手视角选球种和落点。点击开始投球，再点击锁定力度和控球。打者照常瞄准和挥棒。守备由 AI 接管。双方三出局换边，三局平分继续加赛。
5. 退出、刷新或断线会结束房间，不能续局。结束后在终端按 Ctrl+C 停止服务。

投手端计算出手参数，打者端按相同物理模型判定击球。仅自动守备阶段共享画面。每半局重新选择投手，暂不支持牵制。请保持打者页面前台运行。联机使用普通难度，适合可信玩家。GitHub Pages 只提供静态单机页面。
运行 `node --test lan.test.cjs` 检查联机协议。
