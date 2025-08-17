# DeepWiki Markdown 转换器

[![Python](https://img.shields.io/badge/Python-3.8+-blue.svg)](https://www.python.org/downloads/)
[![License](https://img.shields.io/badge/License-LGPL-blue.svg)](https://www.gnu.org/licenses/lgpl-3.0.en.html)
[![Code style: black](https://img.shields.io/badge/code%20style-black-000000.svg)](https://github.com/psf/black)
[![Imports: isort](https://img.shields.io/badge/%20imports-isort-1674b1?style=flat&labelColor=ef8336)](https://pycqa.github.io/isort/)

一个功能强大的 Python 工具，可将 DeepWiki 页面抓取并转换为结构清晰的 Markdown 文件，尤其适合知识库的迁移和备份。

## ✨ 主要特性

- 🚀 **单页转换**：快速转换单个 DeepWiki 页面。
- 📦 **批量处理**：自动发现并转换指定页面下的所有子页面。
- 🎨 **Mermaid 支持**：自动提取 Mermaid.js 图表代码，并将其转换为 Markdown 代码块。
- 🌐 **AI 翻译**：集成 OpenAI API，可将转换后的 Markdown 文件翻译成指定语言。
- 📁 **文件管理**：自动创建与 DeepWiki 结构对应的目录和文件，并支持打包为 ZIP 压缩文件。
- 🔄 **智能重试**：内置请求重试机制，提高网络抓取成功率。
- ⚙️ **配置灵活**：通过 `.env` 文件进行灵活配置，保护敏感信息。
- 🧪 **测试完备**：提供完整的单元测试套件，保证代码质量。

## 🚀 快速开始

### 1. 环境准备

- Python 3.8 或更高版本
- Node.js (用于安装 Playwright 依赖的浏览器)

### 2. 安装与配置

1.  **克隆仓库**
    ```bash
    git clone https://github.com/your-username/deepwiki-markdown-exporter.git
    cd deepwiki-markdown-exporter
    ```

2.  **安装依赖**
    ```bash
    # 安装 Python 依赖
    pip install -r requirements.txt

    # 安装 Playwright 所需的浏览器核心
    playwright install chromium
    ```

3.  **配置环境变量**

    复制环境变量模板文件 `.env.example` 并重命名为 `.env`：
    ```bash
    cp .env.example .env
    ```

    然后编辑 `.env` 文件，填入你的配置。如果不需要翻译功能，可以忽略 OpenAI 相关配置。
    ```env
    # OpenAI API 配置 (可选, 用于翻译功能)
    OPENAI_API_KEY="sk-..."
    OPENAI_BASE_URL="https://api.openai.com/v1"
    OPENAI_MODEL="gpt-4o"

    # 网络请求配置
    REQUEST_TIMEOUT=120
    MAX_RETRIES=3
    ```

### 3. 使用方法

#### 转换单个页面

```bash
python main.py <deepwiki_page_url>
```
*示例:*
```bash
python main.py https://deepwiki.com/user/repo/page
```

#### 批量转换页面

使用 `-b` 或 `--batch` 参数启动批量模式，工具会自动抓取并转换该页面下的所有子页面。

```bash
# 批量转换并保存到默认的 output 目录
python main.py <deepwiki_base_url> -b

# 批量转换并指定输出目录
python main.py <deepwiki_base_url> -b -o my_docs

# 批量转换、指定输出目录并打包为 ZIP 文件
python main.py <deepwiki_base_url> -b -o my_docs -z
```

#### 翻译 Markdown 文件

工具支持在下载时直接进行翻译，也可以单独使用 `core/translator.py` 脚本进行翻译。

**在下载时启用翻译：**

```bash
# 转换单个页面并翻译成中文 (默认)
python main.py <deepwiki_page_url> -t

# 批量转换并翻译成英文
python main.py <deepwiki_base_url> -b -t -l en
```

**单独翻译 Markdown 文件：**

脚本 `core/translator.py` 可用于翻译单个 Markdown 文件。


## 🏗️ 项目结构

```
.
├── core/                   # 核心功能模块
│   ├── converter.py        # HTML 到 Markdown 转换器
│   ├── downloader.py       # 页面下载器
│   ├── orchestrator.py     # 任务流程协调器
│   ├── parser.py           # HTML 解析器
│   ├── scraper.py          # 网页抓取器
│   ├── services.py         # 业务逻辑服务
│   └── translator.py       # AI 翻译器
├── utils/                  # 工具模块
│   ├── file_io.py          # 文件读写与压缩
│   └── mermaid_processor.py # Mermaid 图表处理
├── static/                 # 静态资源
│   └── converter.js        # Mermaid 前端转换脚本
├── main.py                 # 主程序入口
├── config.py               # 配置管理
├── requirements.txt        # Python 依赖列表
├── pyproject.toml          # 项目配置文件 (PEP 621)
├── .env.example            # 环境变量示例
├── .gitignore              # Git 忽略配置
└── README.md               # 就是你正在看的这个文件
```

## 🛠️ 开发与测试

项目遵循高质量的编码标准，并使用以下工具来保证代码质量。

### 代码规范

- **格式化**: [Black](https://github.com/psf/black)
- **导入排序**: [isort](https://pycqa.github.io/isort/)
- **代码检查**: [Flake8](https://flake8.pycqa.org/en/latest/)
- **类型检查**: [Mypy](http://mypy-lang.org/)


## 🤝 贡献指南

欢迎任何形式的贡献！

1.  Fork 本仓库。
2.  创建您的特性分支 (`git checkout -b feature/AmazingFeature`)。
3.  提交您的更改 (`git commit -m '''feat: Add some AmazingFeature'''`)。
4.  将分支推送到远程 (`git push origin feature/AmazingFeature`)。
5.  提交一个 Pull Request。

## 🙏 致谢

本项目的 `static/converter.js` 脚本文件灵感来源并修改自 [zxmfke/deepwiki-md-chrome-extension](https://github.com/zxmfke/deepwiki-md-chrome-extension) 项目，特此感谢原作者的贡献。

## 📄 许可证

本项目基于 GNU LESSER GENERAL PUBLIC LICENSE 发布。详情请参阅 [LICENSE.md](LICENSE.md) 文件。
