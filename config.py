# @Time: 2024-07-31 10:00:00
# @Author: Yang208115
# @File: config.py
# @Desc: 项目的配置文件，包含 API 密钥、URL 和其他设置。

"""模块名称：项目配置
主要功能：集中管理项目的所有可配置项。
"""

# --- OpenAI API 配置 ---
# 从环境变量读取 API 配置，确保安全性
import os
from dotenv import load_dotenv
load_dotenv()

API_KEY = os.getenv("OPENAI_API_KEY", "")
BASE_URL = os.getenv("OPENAI_BASE_URL", "")

# 默认模型配置
DEFAULT_MODEL = os.getenv("OPENAI_MODEL", "gemini-2.5-flash-preview-05-20")

# 请求超时配置（秒）
REQUEST_TIMEOUT = int(os.getenv("REQUEST_TIMEOUT", "120"))

# 最大重试次数
MAX_RETRIES = int(os.getenv("MAX_RETRIES", "3"))

# --- DeepWiki 配置 ---
DEEPWIKI_BASE_URL = "https://deepwiki.com"
