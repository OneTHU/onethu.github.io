#!/usr/bin/env python3
"""Generate the bilingual public site with handwritten Chinese and English copy."""
from pathlib import Path
from html import escape
import json

ROOT = Path(__file__).resolve().parents[1]
REPO = 'https://github.com/smartThise/OneTHU'
RELEASE = REPO + '/releases/latest'
MIRROR = 'https://cloud.tsinghua.edu.cn/d/56f78a2a0b144a6ab737/'
DOWNLOADS = json.loads((ROOT / 'assets/downloads.json').read_text())
VERSION = escape(DOWNLOADS['version'])
BRAND = '<span class="brand brand-logo" aria-label="OneTHU"><span class="p">(</span><span class="word"><i>O</i><i>n</i><i>e</i></span><span></span><span class="p"> </span><span class="u">T</span><span class="u">H</span><span class="u">U</span><span class="p">)</span></span>'
PAGES = {
    'index': ('校园万物，汇于一处。', 'Your campus. In one place.'),
    'download': ('带上 OneTHU。', 'Take OneTHU with you.'),
    'market': ('把能力，继续延伸。', 'Make room for more.'),
    'developers': ('为校园，构建下一步。', 'Build what comes next.'),
    'community': ('一起，让它更好用。', 'Make it better, together.'),
}

for lang in ['zh', 'en']:
    en = lang == 'en'
    base = '../' if en else ''
    folder = ROOT / 'en' if en else ROOT
    folder.mkdir(exist_ok=True)

    def tr(zh, eng):
        return eng if en else zh

    def asset(name):
        return base + 'assets/preview/' + ('en-US/' if en else '') + name

    def docs(name=''):
        return base + 'docs/' + ('en/' if en else '') + name

    def button(text, href, kind=''):
        cls = f'button {kind}'.strip()
        return f'<a class="{cls}" href="{href}"><span>{text}</span><span class="btn-arrow" aria-hidden="true">↗</span></a>'

    def cards(items):
        return (
            '<div class="cards">'
            + ''.join(
                f'<article class="card" data-reveal><span class="card-index">{i + 1:02}</span><h3>{a}</h3><p>{b}</p>{button(tr("了解更多", "Read more"), c) if c else ""}</article>'
                for i, (a, b, c) in enumerate(items)
            )
            + '</div>'
        )

    def image(name, title, wide=False, frame='phone'):
        w = 1440 if 'desktop' in name else 844 if 'landscape' in name else 390
        h = 900 if 'desktop' in name else 390 if 'landscape' in name else 844
        cls = ' '.join(c for c in ['capture', 'wide' if wide else '', f'frame-{frame}'] if c)
        chrome = (
            '<div class="window-dots" aria-hidden="true"><i></i><i></i><i></i></div>'
            if frame == 'desktop'
            else ''
        )
        return (
            f'<figure class="{cls}" data-reveal>'
            f'<div class="capture-media">{chrome}<img src="{asset(name + ".webp")}" alt="{escape(title)}" loading="lazy" width="{w}" height="{h}"></div>'
            f'<figcaption>{title}</figcaption>'
            f'</figure>'
        )

    for key, titles in PAGES.items():
        title = titles[1 if en else 0]
        nav = ''
        for target, label in [
            ('index', tr('概览', 'Overview')),
            ('market', tr('插件', 'Plugins')),
            ('download', tr('下载', 'Download')),
            ('developers', tr('开发者', 'Developers')),
            ('community', tr('交流', 'Community')),
        ]:
            nav += f'<a href="{target}.html"' + (' aria-current="page"' if target == key else '') + '>' + label + '</a>'
        nav += f'<a href="{docs()}">{tr("文档", "Docs")}</a>'
        switch = ('../' + key + '.html') if en else ('en/' + key + '.html')

        head = (
            f'<!doctype html><html lang="{"en" if en else "zh-CN"}"><head>'
            f'<meta charset="utf-8">'
            f'<meta name="viewport" content="width=device-width,initial-scale=1">'
            f'<title>{title} · OneTHU {VERSION}</title>'
            f'<meta name="description" content="OneTHU {VERSION}{tr("：三种模式、统一搜索、OH、OneTHU Harness、清小搭与插件。", ": Three modes, unified search, OH, OneTHU Harness, Xiaoda and plugins.")}">'
            f'<link rel="icon" href="{base}assets/img/icon.png">'
            f'<link rel="canonical" href="https://onethu.github.io/{"en/" if en else ""}{key + ".html" if key != "index" else ""}">'
            f'<link rel="alternate" hreflang="{"zh-CN" if en else "en"}" href="https://onethu.github.io/{key + ".html" if en else "en/" + key + ".html"}">'
            f'<link rel="stylesheet" href="{base}assets/site.css">'
            f'<meta property="og:image" content="https://onethu.github.io/assets/preview/{"en-US/" if en else ""}home-desktop.webp">'
            f'<script type="module" src="{base}assets/site.js"></script>'
            f'</head><body data-page="{key}">'
            f'<div class="ambient-field" aria-hidden="true"><span class="orb orb-a"></span><span class="orb orb-b"></span><span class="orb orb-c"></span></div>'
            f'<a class="skip" href="#main">{tr("跳至内容", "Skip to content")}</a>'
            f'<header class="top-shell"><div class="top">'
            f'<a class="brand-link" href="index.html">{BRAND}</a>'
            f'<nav aria-label="{tr("主导航", "Main navigation")}">{nav}</nav>'
            f'<a class="language" data-language href="{switch}" lang="{"zh-CN" if en else "en"}">{"中文" if en else "EN"}</a>'
            f'</div></header>'
            f'<main id="main">'
        )

        if key == 'index':
            studio_scenes = [
                ('home', tr('首页', 'Home')),
                ('schedule', tr('课表', 'Schedule')),
                ('learn', tr('学堂', 'Learn')),
                ('oh', tr('小OH', 'OH')),
            ]
            scene_btns = ''.join(
                f'<button type="button" data-studio-scene="{sid}" aria-pressed="{str(sid == "home").lower()}">{slabel}</button>'
                for sid, slabel in studio_scenes
            )
            body = (
                f'<section class="hero wrap">'
                f'<div class="hero-copy">'
                f'<div class="hero-mark">{BRAND}</div>'
                f'<p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>OneTHU {VERSION} / Revolution</p>'
                f'<h1>{title}</h1>'
                f'<p class="lead">{tr("学习、生活、灵感。<br>主题、壁纸与布局，都按你的习惯来。", "Study. Campus life. Your next idea.<br>Your themes. Your wallpapers. Your layout.")}</p>'
                f'<div class="actions">{button(tr("下载 OneTHU", "Download OneTHU"), "download.html", "primary")}{button(tr("清华云盘下载", "Tsinghua Cloud download"), "download.html#cloud-downloads")}</div>'
                f'<div class="platform-pills" aria-label="{tr("支持平台", "Supported platforms")}">'
                f'<span>macOS</span><span>Windows</span><span>Android</span>'
                f'</div>'
                f'</div>'
                f'<div class="studio" data-studio data-preview-base="{asset("")}" aria-label="{tr("随滚动与交互展开的模拟界面三维演示", "Interactive scroll-driven 3D demonstration of sample app screens")}">'
                f'<div class="studio-aurora" aria-hidden="true"></div>'
                f'<img class="studio-poster" src="{asset("home-full.webp")}" alt="{tr("完整模式模拟首页", "Full-mode home with sample data")}" width="390" height="844">'
                f'<canvas aria-hidden="true"></canvas>'
                f'<span class="studio-hint" aria-hidden="true">{tr("拖拽旋转 · 滚动联动", "Drag to orbit · Scroll")}</span>'
                f'<div class="studio-controls" role="group" aria-label="{tr("切换三维预览画面", "Switch 3D preview screen")}">{scene_btns}</div>'
                f'<span class="studio-label">{tr("模拟数据 · 跨端实时三维舞台", "Sample data · Real-time 3D stage")}</span>'
                f'</div>'
                f'</section>'
                f'<section class="wrap section" id="modes">'
                f'<div class="section-head" data-reveal>'
                f'<p class="eyebrow">01 / {tr("自由选择", "YOUR PACE")}</p>'
                f'<h2>{tr("刚刚好，也可以全都要。", "Just enough. Or everything.")}</h2>'
                f'<p class="section-lead">{tr("三种模式共享统一搜索与 OH。随时按心情或场景切换，你在完整模式排好的白板、设置与数据都会稳稳保留。", "All three modes share unified search and OH. Switch whenever your day changes—your Full-mode layout, settings, and data stay right where you left them.")}</p>'
                f'</div>'
                f'<div class="mode-tabs" role="tablist" aria-label="{tr("使用模式", "Experience modes")}"><span class="mode-indicator" aria-hidden="true"></span>'
            )
            modes = [
                ('simple', tr('极简', 'Minimal'), tr('五个 OneShot 快捷入口，加上今日待办与课程，清清爽爽专注眼前事。', 'Five OneShot shortcuts alongside today’s tasks and classes—clean, calm, and focused.')),
                ('practical', tr('实用', 'Practical'), tr('把高频功能留在手边，一步打开更多常用校园服务。', 'Keep everyday actions close at hand, with the rest of campus one tap away.')),
                ('full', tr('完整', 'Full'), tr('自由白板、多标签页、OneGO、暂存箱、组织协作、插件与清小搭全面展开。', 'Unfold freeform whiteboards, tabs, OneGO, the staging box, organizations, plugins, and Xiaoda.')),
            ]
            for mode, label, description in modes:
                body += f'<button role="tab" id="tab-{mode}" aria-controls="mode-{mode}" aria-selected="{str(mode == "full").lower()}" tabindex="{0 if mode == "full" else -1}">{label}</button>'
            body += '</div><div class="mode-grid">'
            for mode, label, description in modes:
                body += (
                    f'<article class="mode-panel" id="mode-{mode}" role="tabpanel" aria-labelledby="tab-{mode}">'
                    f'<div class="mode-copy"><span class="mode-pill">{label}</span><h3>{label}</h3><p>{description}</p>{button(tr("比较模式", "Compare modes"), docs("experience-modes/"))}</div>'
                    f'{image("home-" + mode, label, False, "phone")}'
                    f'</article>'
                )
            body += '</div></section>'
            body += (
                f'<section class="section wrap" id="features">'
                f'<div class="section-head" data-reveal><p class="eyebrow">02 / {tr("一个入口", "ONE PLACE")}</p><h2>{tr("先找到，再做到。", "Find it. Then make it happen.")}</h2></div>'
                + cards([
                    (tr('统一搜索', 'Unified search'), tr('点开 OH 胶囊即可搜索应用功能、校园服务与已接入内容，一键直达目标页面。', 'Search app features, campus services, and connected content from the OH capsule and jump straight there.'), docs('oh-and-xiaoda/')),
                    (tr('OH · OneTHU Harness', 'OH · OneTHU Harness'), tr('在完整模式中调用已授权的应用工具与插件；在精简模式中也能接入自定义模型 API 与微信、飞书通道。', 'Call authorized app tools and plugins in Full mode, or connect your own model API and WeChat/Feishu channels in lighter modes.'), docs('oh-and-xiaoda/')),
                    (tr('清小搭 + 轻量技能', 'Xiaoda + lightweight skills'), tr('逛逛清小搭智能体与技能广场：轻量同步 JavaScript 技能可在内置 QuickJS 沙箱直接运行，复杂环境技能可导出到电脑端 Agent 执行。', 'Browse Xiaoda agents and skills—lightweight synchronous JavaScript runs right inside QuickJS, while heavier workflows export cleanly to your desktop agent.'), docs('oh-and-xiaoda/')),
                ])
                + '</section>'
            )
            body += (
                f'<section class="section wrap story-section">'
                f'<div class="split story glass-stage" data-reveal>'
                f'<div class="story-copy"><p class="eyebrow">03 / {tr("长按，提起，收好", "HOLD. LIFT. KEEP.")}</p><h2>{tr("一处暂存。<br>下一步，从容。", "Keep it here.<br>Take it further.")}</h2>'
                f'<p>{tr("长按作业、课件或白板组件，拖向高亮的暂存箱按钮松手即可收好；已接入的标签页、工作区、搜索结果、日程、名片、邮件与云盘文件也同样顺手。", "Press and hold an assignment, course file, or whiteboard widget, glide it onto the highlighted staging button, and let go. Tabs, workspaces, search hits, events, cards, mail, and cloud files work the same way.")}</p>'
                f'<p>{tr("收纳后可生成在线短口令快捷分享给同学（日常分享推荐使用短口令，连接比 NFC 更稳当）。", "Generate an online short code whenever you want to pass items along—short codes are our recommended way to share reliably across devices.")}</p>'
                f'{button(tr("查看支持范围", "See supported items"), docs("sharing-and-organizations/"))}</div>'
                f'<figure class="video-device"><div class="device-shell"><span class="device-island" aria-hidden="true"></span><video data-demo muted loop playsinline controls preload="none" poster="{asset("tasks.webp")}"><source src="{asset("vault-drag.mp4")}" type="video/mp4"></video></div><figcaption>{tr("真实交互录制 · 采用模拟数据演示", "Recorded from the live UI with sample data")}</figcaption></figure>'
                f'</div></section>'
            )
            body += (
                f'<section class="section wrap" id="shots">'
                f'<div class="section-head" data-reveal><p class="eyebrow">04 / {tr("横竖之间", "ROOM TO WORK")}</p><h2>{tr("小屏清晰。大屏舒展。", "Clear on a phone. Roomy on a desktop.")}</h2>'
                f'<p class="section-lead">{tr("下方画面全部截取自应用内置的模拟数据视图，兼顾手机横竖屏与桌面大屏，并支持中英多语言界面切换。", "Every screen below is captured directly from the app’s sample-data view across portrait, landscape, and desktop layouts, with built-in multilingual UI support.")}</p></div>'
                f'<div class="gallery">'
                + image('learn', tr('网络学堂', 'Learning platform'), False, 'phone')
                + image('schedule', tr('日程与作业截止', 'Schedule and deadlines'), False, 'phone')
                + image('xiaoda', tr('清小搭', 'Xiaoda'), False, 'phone')
                + image('home-landscape', tr('手机横屏', 'Phone landscape'), True, 'landscape')
                + image('home-desktop', tr('完整模式大屏', 'Full mode on a large screen'), True, 'desktop')
                + '</div></section>'
            )

        elif key == 'developers':
            body = (
                f'<section class="wrap section page-intro">'
                f'<p class="eyebrow">DEVELOPERS / {VERSION}</p>'
                f'<h1>{title}</h1>'
                f'<p class="lead">{tr("从一次本地运行，到一个真正融入校园日常的工具。", "From a local checkout to a tool that feels at home on campus.")}</p>'
                f'<div class="actions">{button(tr("开发文档", "Developer docs"), docs("developers/"), "primary")}{button("GitHub", REPO)}</div>'
                f'</section>'
            )
            body += (
                f'<section class="wrap section">'
                f'<div class="section-head"><p class="eyebrow">ENGINEERING</p>'
                f'<h2>{tr("工程与扩展入口", "Build and extend")}</h2></div>'
                + cards([
                (tr('本地构建', 'Build locally'), tr('准备好 Node.js 20+、pnpm、Rust stable 以及对应系统的 Tauri 环境，拉取子模块并安装依赖即可启动开发。', 'Set up Node.js 20+, pnpm, Rust stable, and Tauri platform prerequisites, then initialize submodules and install dependencies.'), docs('developers/')),
                (tr('插件与 API', 'Plugins and APIs'), tr('支持 JS 插件、桌面 Rust sidecar 与 Android 内嵌插件三种形态；当前源码开放 41 个命名空间、297 个方法入口，由门面层统一管理权限。', 'Build JS plugins, desktop Rust sidecars, or Android embedded plugins across 41 namespaces and 297 method entries with unified facade permissions.'), docs('api-surface/')),
                (tr('OneTHU Harness', 'OneTHU Harness'), tr('独立的 Rust 智能体子模块，通过宿主命令与工具桥接入 OneTHU；模型、MCP、IM 与技能协作方式详见集成文档。', 'A standalone Rust agent submodule bridged to OneTHU host commands and tools—see the guide for model, MCP, IM, and skill integration.'), docs('oh-and-xiaoda/')),
                (tr('OneGUI', 'OneGUI'), tr('所有设计令牌、主题与壁纸动态注入、基础组件与动效规范均沉淀在 packages/gui，插件与新页面可直接复用。', 'Design tokens, dynamic theme and wallpaper injection, components, and motion recipes live in packages/gui, ready for pages and extensions to share.'), docs('design-language/')),
                (tr('技能运行环境', 'Skill runtimes'), tr('内置 QuickJS 沙箱适合轻量纯同步脚本（2 秒限时、32 MiB 内存）；涉及 Python、Node 依赖或常驻进程的技能可导出至桌面 Agent 运行。', 'Built-in QuickJS handles fast synchronous scripts (2 s, 32 MiB), while skills needing Python, Node packages, or local processes export smoothly to a desktop agent.'), docs('oh-and-xiaoda/')),
                (tr('贡献与调试', 'Contribute and test'), tr('提交前欢迎运行类型检查、多语言校验与对应测试，并在手机视口确认排版；反馈问题时记得使用模拟数据或隐去个人凭据。', 'Run typechecks, i18n checks, and layout reviews on mobile viewports before submitting—and keep credentials and personal details redacted in bug reports.'), docs('developers/')),
            ]) + '</section>'
            )
            body += (
                f'<section class="wrap section">'
                f'<div class="section-head"><p class="eyebrow">ARCHITECTURE</p>'
                f'<h2>{tr("架构、协议与网关", "Architecture, protocols and Gateway")}</h2></div>'
                + cards([
                (tr('系统架构', 'System architecture'), tr('从数据模型出发，串联客户端界面、SDK、API、CLI、智能体调度、OneTHU Gateway 与 OneGUI 的协作脉络与各平台支持进展。', 'Follow how the data model, app UI, SDK, APIs, CLI, agent scheduler, OneTHU Gateway, and OneGUI fit together across platforms.'), docs('architecture/')),
                (tr('API 参考与协议', 'API reference and protocols'), tr('按插件门面、SDK 服务、命令行或 MCP 选择合适的接入方式，查阅参数格式、权限声明与账号归属约定。', 'Pick the right interface—plugin facade, SDK operations, CLI, or MCP—and check parameter schemas, permissions, and account scoping.'), docs('api-reference/')),
                (tr('OneTHU Gateway', 'OneTHU Gateway'), tr('了解纯本机回环代理拓扑、应用内站点开关与自定义网址、极简液态玻璃接管动效、官方 SSO 续接与系统代理自动恢复机制。', 'Dive into loopback-only proxy topology, in-app site toggles and custom URLs, monochrome Liquid Glass takeover animations, official SSO handoff, and clean proxy restoration.'), docs('architecture/gateway/')),
            ]) + '</section>'
            )
            body += (
                f'<section class="wrap section code-block" data-reveal>'
                f'<h2>{tr("开始运行", "Start here")}</h2>'
                f'<div class="terminal-window">'
                f'<div class="terminal-bar"><div class="window-dots" aria-hidden="true"><i></i><i></i><i></i></div><span>zsh · OneTHU</span><button type="button" class="copy-btn" data-copy-code>{tr("复制命令", "Copy")}</button></div>'
                f'<pre><code>git clone --recurse-submodules {REPO}.git\ncd OneTHU\ngit switch dev3\ngit submodule update --init --recursive\npnpm install\npnpm dev</code></pre>'
                f'</div>'
                f'<p>{tr("pnpm dev 可在浏览器里快速调试界面；需要联调校园网络、凭据存储、本地文件与技能 IPC 时，请通过 Tauri 启动原生宿主。", "pnpm dev launches a quick browser preview for UI work; run inside the Tauri host whenever you need campus networking, credentials, local files, or skill IPC.")}</p>'
                f'{button(tr("阅读构建说明", "Build instructions"), docs("developers/"))}'
                f'</section>'
            )

        elif key == 'download':
            downloads = DOWNLOADS
            revision = (
                f'<div class="release-notes" data-reveal>'
                f'<p class="fine">{tr("0.11.4-fix-3 修复了保留数据升级后因缺少 CLI 目录引起的登录受阻问题，并补齐了清华云盘更新检查所需的原生参数；原有登录态、二次验证与多账号隔离均完好保留，未登录时也可直接检查更新。", "Version 0.11.4-fix-3 fixes a sign-in issue when the CLI data folder is absent after an upgrade, and supplies the native parameter needed for Tsinghua Cloud update checks. Existing sign-in state, 2FA, and account isolation carry over cleanly, and update checks work even before signing in.")}</p>'
                f'<p class="fine">{tr("登录页现已支持浏览更新日志、手动检查并一键下载安装新版本（覆盖三种模式与中英双语）；正在输入账号或验证码时会自动安静等待，并支持延后 1 小时、1 天或 7 天提醒。", "You can now read release notes, check for updates, and install new builds right from the sign-in screen in all modes and both languages. Automatic prompts stay out of your way while typing credentials or codes, with 1-hour, 1-day, or 7-day snooze options.")}</p>'
                f'<p class="fine">{tr("支持从早期正式版直接覆盖升级并保留全部数据与设置；若旧版本遇到登录异常，直接下载下方安装包覆盖安装即可恢复（旧版更新器可能显示兼容版本号 0.11.5，实际安装版本为 0.11.4-fix-3）。", "Upgrade directly over earlier releases with all your data and settings intact. If an older build has trouble signing in, simply install the package below (legacy updaters may display compatibility number 0.11.5 for 0.11.4-fix-3).")}</p>'
                f'</div>'
            ) if downloads['version'] == '0.11.4-fix-3' else ''
            if downloads['version'] == '0.11.5':
                revision = (
                    f'<div class="release-notes" data-reveal>'
                    f'<p class="fine">{tr("0.11.5 更新了液态玻璃界面、手机分段栏、校园会话恢复和选课工作台。桌面完整模式可以从独立页面管理 OneTHU Gateway。", "OneTHU 0.11.5 updates the glass interface, phone tabs, campus session recovery, and course registration. A dedicated Gateway page is available in desktop Full mode.")}</p>'
                    f'<a href="{docs("release-0.11.5/")}">{tr("阅读更新说明", "Read the release notes")}</a>'
                    f'</div>'
                )
            body = (
                f'<section class="wrap section page-intro">'
                f'<p class="eyebrow">DOWNLOAD / {escape(downloads["version"])}</p>'
                f'<h1>{title}</h1>'
                f'<p class="lead">{tr("选好系统，直接下载。", "Choose your platform. Download directly.")}</p>'
                f'<p class="fine">{tr("清华云盘与 GitHub 提供同一批构建安装包，均附带 SHA-256 校验值供核对。", "Tsinghua Cloud and GitHub host the exact same release builds, complete with SHA-256 checksums.")}</p>'
                f'{revision}</section>'
                f'<section class="wrap download-section" id="cloud-downloads"><div class="download-grid">'
            )
            for platform, label, kind, description in [
                ('macos', 'macOS', 'DMG', tr('适用于 Apple Silicon（M 系列）Mac。', 'For Apple Silicon (M-series) Macs.')),
                ('windows', 'Windows', 'EXE', tr('适用于 x64 电脑，需要 WebView2。', 'For x64 PCs. Requires WebView2.')),
                ('android', 'Android', 'APK', tr('ARM64 正式签名包，可从 0.10 正式版平滑升级。', 'ARM64 release build, compatible with 0.10 release upgrades.')),
            ]:
                a = downloads['assets'][platform]
                size = f'{a["size"] / 1024 / 1024:.1f} MB'
                body += (
                    f'<article class="download-card" data-platform="{platform}" data-reveal>'
                    f'<div class="download-heading"><span class="download-format">{kind}</span><span class="download-version">v{escape(a["version"])}</span></div>'
                    f'<h2>{label}</h2>'
                    f'<p class="download-spec">{escape(a["architecture"])} · {size}</p>'
                    f'<p class="download-description">{description}</p>'
                    f'<div class="download-actions">'
                    f'{button(tr("清华云盘直接下载", "Download from Tsinghua Cloud"), escape(a["url"], quote=True), "primary cloud-download")}'
                    f'{button(tr("GitHub 下载", "Download from GitHub"), escape(a["githubUrl"], quote=True), "github-download")}'
                    f'</div>'
                    f'<a class="download-folder" href="{escape(a["folderUrl"], quote=True)}">{tr("查看云盘系统目录", "Browse cloud platform folder")} ↗</a>'
                    f'<details class="download-checksum"><summary>SHA-256</summary><code>{a["sha256"]}</code></details>'
                    f'</article>'
                )
            verified = escape(downloads['verifiedAt'][:10])
            body += (
                f'</div>'
                f'<div class="download-verification" data-reveal><span class="verification-mark" aria-hidden="true">✓</span><div><p>{tr("三端云盘安装包已完成校验", "All three cloud installers verified")}</p><small>{tr("最近核验", "Last verified")}: {verified} · {tr("已逐一核对 Android、macOS、Windows 云盘目录中的最新版本号、文件体积与完整哈希值。", "Checked latest versions, file sizes, and full SHA-256 hashes across the Android, macOS, and Windows folders.")}</small></div></div>'
                f'<div class="actions">{button(tr("清华云盘全部版本", "All cloud versions"), MIRROR)}{button(tr("更新说明与全部产物", "Release notes and all assets"), RELEASE)}{button(tr("下载校验文件", "Download checksums"), MIRROR + "files/?p=%2FSHA256SUMS.txt&amp;dl=1")}</div>'
                f'</section>'
                f'<section class="wrap section" data-reveal><h2>{tr("首次打开", "First launch")}</h2><p class="section-lead">{tr("选好界面语言与喜欢的模式，用清华统一认证登录并按提示完成验证即可开始使用。若此前安装过 Android 测试签名包，建议先导出备份数据再换装正式版。", "Pick your language and preferred mode, then sign in with Tsinghua SSO. If you previously used a debug-signed Android test build, export a backup before switching to the release APK.")}</p><div class="actions">{button(tr("安装与上手指南", "Setup and troubleshooting"), docs("getting-started/"))}</div></section>'
            )

        elif key == 'market':
            body = (
                f'<section class="wrap section page-intro">'
                f'<p class="eyebrow">PLUGINS / FULL MODE</p>'
                f'<h1>{title}</h1>'
                f'<p class="lead">{tr("在应用内「我的 → 插件」即可安装和管理扩展。启用前可留意插件申请的权限与适用平台（如桌面端专用 sidecar 插件）。", "Install and manage extensions under My → Plugins, where you can review requested permissions and target platforms before enabling them.")}</p>'
                f'<div class="actions">{button(tr("打开插件注册表", "Browse the plugin registry"), "https://github.com/smartThise/OneTHU-Market", "primary")}{button(tr("开发插件", "Build a plugin"), docs("plugin-development/"))}</div>'
                f'</section>'
                f'<section class="wrap section">'
                + cards([
                    (tr('界面扩展', 'UI extensions'), tr('借助宿主 API 与 OneGUI 组件库，自然地扩展新页面、快捷入口与白板卡片。', 'Create new pages, shortcuts, and whiteboard widgets that feel native using host APIs and OneGUI components.'), docs('plugin-development/')),
                    (tr('智能体与工具', 'Agents and tools'), tr('OneTHU Harness 可将已授权的工具接入 OH 对话；清小搭技能则可根据复杂度在内置沙箱或电脑端运行。', 'OneTHU Harness connects authorized tools to OH, while Xiaoda skills run in QuickJS or pair with a desktop agent.'), docs('oh-and-xiaoda/')),
                    (tr('多端交付形态', 'Delivery formats'), tr('插件分为跨端 JS 扩展、桌面 Rust sidecar 与 Android 内嵌模块；涉及外部命令行依赖的插件需在电脑端配好相应环境。', 'Extensions ship as portable JS bundles, desktop Rust sidecars, or Android modules—plugins with external CLI dependencies simply pair with your desktop setup.'), docs('developers/')),
                ])
                + '</section>'
            )

        else:
            body = (
                f'<section class="wrap section page-intro">'
                f'<p class="eyebrow">COMMUNITY</p>'
                f'<h1>{title}</h1>'
                f'<p class="lead">{tr("清晰的复现线索，能让每一次修复都更快落地。", "Clear steps help every fix land faster.")}</p>'
                f'</section>'
                f'<section class="wrap section">'
                + cards([
                    (tr('问题反馈', 'Report an issue'), tr('欢迎附上版本号、操作系统、当前模式、复现步骤与脱敏诊断日志；为保护账号安全，提交前请隐去密码、Token、二维码与个人课程隐私。', 'Share your app version, OS, experience mode, steps to reproduce, and redacted logs—and keep passwords, tokens, QR codes, and personal course details private.'), REPO + '/issues'),
                    (tr('功能建议', 'Feature ideas'), tr('聊聊你的日常使用场景、期待的效果，或是哪里用起来还不够顺手。', 'Tell us about your campus workflow, what would make it smoother, and what you wish OneTHU could do next.'), REPO + '/issues'),
                    (tr('开源与许可', 'Source and license'), tr('自有代码采用自定义 OneTHU 非商业许可，包含非商业使用、保护清华信息服务秩序及公开复用注明来源等约定；使用或分发前请查阅许可说明。', 'Original code uses the custom OneTHU Noncommercial License—covering noncommercial use, campus fair-use rules, and source attribution on public reuse.'), docs('license/')),
                ])
                + '</section>'
            )

        if key == 'market':
            body += (
                f'<section class="section wrap" id="registry">'
                f'<h2>{tr("插件目录", "Plugin directory")}</h2>'
                f'<p class="fine">{tr("以下插件信息实时同步自社区注册表，保留插件作者填写的原始描述。", "Plugin names, versions, and descriptions sync directly from the community registry.")}</p>'
                f'<label class="market-search">{tr("搜索插件", "Search plugins")}<input id="market-search" type="search" placeholder="{tr("名称、作者或描述", "Name, author or description")}"></label>'
                f'<div id="market-filters" class="market-filters" aria-label="{tr("插件类别", "Plugin categories")}"></div>'
                f'<p id="market-status" role="status">{tr("正在加载插件目录…", "Loading plugin registry…")}</p>'
                f'<div id="market-grid" class="cards"></div>'
                f'<noscript><p>{tr("启用 JavaScript 即可在线筛选目录，也可以直接点击上方按钮前往 GitHub 注册表仓库浏览。", "Enable JavaScript to search and filter here, or browse the registry repository directly via the link above.")}</p></noscript>'
                f'</section>'
            )
        if key == 'community':
            body += (
                f'<section class="section wrap" id="qq">'
                f'<div class="split glass-stage" data-reveal>'
                f'<div><h2>{tr("用户交流群", "User community")}</h2><p class="section-lead">{tr("欢迎用手机 QQ 扫码加入交流群，一起讨论用法与反馈体验；若遇到群二维码过期，随时到 GitHub Issues 留言提醒更新。", "Scan with QQ to join the user group for tips, discussion, and feedback—and drop a note on GitHub Issues if the QR code ever expires.")}</p></div>'
                f'<figure class="capture qr-card"><div class="capture-media"><img src="{base}assets/img/qrcode_group.jpg" alt="{tr("OneTHU 公开 QQ 用户群二维码", "Public OneTHU QQ user-group QR code")}" width="400" height="400" loading="lazy"></div><figcaption>{tr("扫码加入 OneTHU QQ 用户交流群", "Scan to join the OneTHU QQ community group")}</figcaption></figure>'
                f'</div></section>'
            )
        if key == 'developers':
            body += (
                f'<section class="section wrap" id="cli-sdk" data-reveal>'
                f'<h2>OneTHU CLI / SDK</h2>'
                f'<p class="section-lead">{tr("提供独立命令行、可嵌入 SDK 与 MCP 接口，与桌面端共享账号会话、日程与定时任务；电脑端可按需安装常驻后台，手机端 OH 则直接调用内置应用服务。", "Use the standalone CLI, embeddable SDK, and MCP server with shared sessions, schedules, and tasks—install the resident daemon on desktop when needed, while mobile OH runs straight on built-in app services.")}</p>'
                f'<div class="actions">{button(tr("CLI 与常驻后台指南", "CLI and resident runtime guide"), docs("onethu-cli/"), "primary")}{button(tr("OH 应用接口与权限", "OH services and permissions"), docs("oh-app-services/"))}{button("macOS CLI ZIP", REPO + f"/releases/download/v{VERSION}/OneTHU-CLI_{VERSION}_darwin_arm64.zip")}{button("Windows CLI ZIP", REPO + f"/releases/download/v{VERSION}/OneTHU-CLI_{VERSION}_win32_x64.zip")}{button(tr("CLI / SDK 全部产物", "All CLI / SDK assets"), RELEASE)}</div>'
                f'</section>'
            )
            report = json.loads((ROOT / 'assets/contributors.json').read_text())
            body += (
                f'<section class="section wrap" id="contributors" data-contributors-root="{base}assets/contributors.json">'
                f'<div class="section-head" data-reveal><p class="eyebrow">CONTRIBUTORS</p><h2>{tr("每一份贡献，都在这里。", "Every contribution belongs here.")}</h2>'
                f'<p class="section-lead">{tr("基于官方分支（main、dev3、web）自动统计并随 GitHub 最新提交实时刷新：累计新增源码超过 10,000 行的贡献者标记为「主要贡献者」（排除合并重复、生成代码、依赖、语言词典、测试夹具与非代码文件），所有提交作者与署名共同作者均完整收录。代码行数仅作规模参考，每一份设计、测试、文档与反馈都同样珍贵。", "Automatically compiled across official branches (main, dev3, web) and refreshed live with new GitHub commits: contributors with more than 10,000 cumulative added source-code lines are marked as Major Contributors (excluding merge duplicates, generated or vendor code, localization dictionaries, fixtures, and non-code files), alongside every commit author and credited coauthor. Line counts reflect code volume only—design, testing, docs, and feedback matter just as much.")}</p></div>'
                f'<div class="contributors" data-contributors-grid>'
            )
            for person in report['contributors']:
                name = escape(person['name'])
                label = f'<a href="{escape(person["github"])}">{name} ↗</a>' if person['github'] else name
                body += (
                    f'<article class="contributor"><strong>{label}</strong>'
                    f'<small>{person["codeAdded"]:,} {tr("新增代码行", "added code lines")} · {person["commits"]:,} {tr("次提交", "commit" if person["commits"] == 1 else "commits")}</small>'
                    + ('<span class="badge">' + tr('主要贡献者', 'Major contributor') + '</span>' if person['major'] else '')
                    + '</article>'
                )
            body += (
                f'</div><p class="fine" data-contributors-meta>{tr("统计更新时间", "Snapshot updated")}: {escape(report["generatedAt"][:10])} · {tr("统计提交", "Source commit")}: <a href="{REPO}/commit/{report["ref"]}">{report["ref"][:8]}</a>. {tr("已关联的同一 GitHub 账号自动合并，页面打开时实时同步最新提交。", "Linked GitHub identities merge automatically and sync live with the latest commits.")}</p>'
                f'<div class="actions">{button(tr("统计明细与口径", "Methodology and details"), docs("contributors/"))}</div></section>'
            )

        foot = (
            f'</main><footer class="footer wrap">'
            f'<div class="footer-card">'
            f'<div class="footer-brand">{BRAND}<span class="release">{VERSION} · Revolution</span></div>'
            f'<p>{tr("由同学与社区用爱维护的非官方校园工具，具体功能随学校系统与网络状态运行。", "A community-built unofficial campus companion; service availability follows university systems and network access.")}</p>'
            f'<div class="footer-links"><a href="{docs("privacy-and-troubleshooting/")}">{tr("隐私与诊断", "Privacy and diagnostics")}</a><a href="{REPO}">GitHub</a><a href="{docs()}">{tr("文档", "Documentation")}</a><a href="{switch}">{"中文" if en else "English"}</a></div>'
            f'</div></footer></body></html>'
        )
        (folder / (key + '.html')).write_text(head + body + foot)

print('Generated 10 bilingual pages')
