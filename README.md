# G3M Pro for macOS

漫步者 HECATE G3M Pro **升级版** 的非官方本地控制台。Python 通过 HID 与鼠标通信，浏览器提供浅色 Material Design 3 界面。

**[下载最新测试版](https://github.com/LeeWikie/g3m-pro-macos/releases)** · [功能与验证范围](功能核对.md) · [官方产品资料](https://www.edifier.com/cn/product/product-789.html)

## 适配范围

| 连接 | 硬件 ID | 验证 |
|---|---|---|
| 2.4 GHz | 35BB:D3FB | 实机读取、DPI 切换和还原 |
| USB 有线 | 35BB:D3FC | 代码支持，未实机验证 |
| 蓝牙或旧版 G3M Pro | — | 不支持 |

## 启动

Apple Silicon 启动包内含适配 macOS arm64 CPython 3.9 的 hidapi。需已安装 Apple 命令行工具且 /usr/bin/python3 为 3.9。解压到可写目录，双击「启动.command」。请保留终端窗口，使用 Control+C 退出。此版本未经 Apple 公证。如果 macOS 阻止启动或 Python 版本不同，可从源码运行。

使用支持虚拟环境的 Python 3.9 或更高版本，在源码目录运行：

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python server.py
```

只连接一个受支持设备。浏览器访问 http://127.0.0.1:39763/ 。页面自动重连，鼠标休眠时移动即可唤醒。

## 操作

- 按键设置：点击鼠标图上的编号或键名，选择基础键、滚动、DPI、连点、组合键、多媒体或宏。至少保留一个主键。
- 性能设置：DPI 按数值升序显示。点已保存的档位会立即写入；用 × 移除对应档位，末尾 ＋ 添加。修改数值、颜色、回报率、功耗和传感器设置后核对差异并应用。
- 宏管理：在当前页面录制或编辑最多 70 个事件，保存后在按键页绑定。宏导入导出使用本工具的 JSON。
- 鼠标设置：电量、固件版本、休眠、远距离模式、配对与重置。**改键、宏播放、配对和重置尚未真机验证。** 重置会清空板载设置。未实现固件更新。
- 配置方案：浏览器本地保存和导入导出。写入前在 backups 目录备份，优先使用 JSON 恢复已识别参数。写入中断可能部分生效，没有自动回滚。原始 .flash 镜像不支持直接回写。

## 数据与授权

服务只监听本机。配置、宏和备份留在本地。产品图片从漫步者官网 CDN 加载，可能产生对该站点的网络请求。没有网络仍可通过文字按钮调节参数。照片、品牌标识归原权利人所有。本项目与漫步者无隶属或授权关系。

协议实现参考 [956zs/hecatectl](https://github.com/956zs/hecatectl)，保留上游 MIT 许可。Material Web、Lit 和图标授权见 [第三方许可](第三方许可.txt)。启动包中的 hidapi 许可随库附带。

## 开发

运行模拟设备测试，不会写入真实设备：

```sh
.venv/bin/python tests/test_driver.py
```

已包含前端构建产物。如需重新生成：

```sh
npm install --no-save @material/web@2.5.0 @mdi/js@7.4.47 esbuild@0.28.2
npx esbuild material.js --bundle --minify --outfile=material.bundle.js
```
