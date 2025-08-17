# @Time: 2024-07-30 18:00:00
# @Author: Yang208115
# @File: services.py
# @Desc: 提供核心业务服务，协调抓取、转换和文件保存。

"""模块名称：核心服务
主要功能：提供核心业务服务，协调抓取、转换和文件保存。
"""

import asyncio
from typing import Optional

from playwright.async_api import Page

from utils import file_io, mermaid_processor

from . import converter
from .converter import ConversionError


class ServiceError(Exception):
    """服务层操作中的自定义异常。"""

    pass


async def process_and_save_page(url: str, output_dir: str, page: Page, max_retries: int = 3) -> Optional[str]:
    """处理单个页面：抓取、转换并保存为 Markdown。

    Args:
        url (str): 要处理的页面 URL。
        output_dir (str): 保存 Markdown 文件的目标目录。
        page (Page): Playwright 的 Page 对象。
        max_retries (int, optional): 最大重试次数。默认为 3。

    Returns:
        Optional[str]: 成功时返回保存的文件路径，失败时返回 None。

    Raises:
        ServiceError: 当处理过程中发生不可恢复的错误时抛出。
    """
    if not url or not url.strip():
        raise ServiceError("URL 不能为空")

    if not output_dir or not output_dir.strip():
        raise ServiceError("输出目录不能为空")

    for attempt in range(max_retries + 1):
        try:
            print(f"开始处理页面 (尝试 {attempt + 1}/{max_retries + 1}): {url}")

            # 1. 导航到页面
            await page.goto(url, wait_until="networkidle", timeout=120000)

            # 等待页面完全加载
            await page.wait_for_load_state("domcontentloaded")
            await asyncio.sleep(2)  # 额外等待确保动态内容加载

            # 2. 执行 JS 将 Mermaid SVG 转为代码块
            try:
                await mermaid_processor.convert_svg_to_mermaid_via_js(page)
            except Exception as e:
                print(f"警告：Mermaid 处理失败，继续处理: {e}")

            # 3. 获取 HTML 内容并转换为 Markdown
            html_content = await page.content()
            if not html_content or not html_content.strip():
                raise ServiceError(f"页面 {url} 返回空内容")

            markdown_content, title = converter.html_to_markdown(html_content)

            if not markdown_content or not markdown_content.strip():
                print(f"警告：页面 {url} 转换后内容为空")
                markdown_content = (f"# {title}\n\n页面内容为空或无法解析。\n\n"
                                    f"原始 URL: {url}")

            # 4. 保存 Markdown 文件
            saved_path = file_io.save_markdown(markdown_content, title, output_dir)
            print(f"页面处理完成: {url}")
            return saved_path

        except ConversionError as e:
            error_msg = (f"处理页面 {url} 时发生错误 "
                         f"(尝试 {attempt + 1}): {str(e)}")
            print(error_msg)

            if attempt == max_retries:
                print(f"页面 {url} 处理失败，已达到最大重试次数")
                return None
            else:
                print("等待 2 秒后重试...")
                await asyncio.sleep(2)

        except Exception as e:
            error_msg = (f"处理页面 {url} 时发生未知错误 "
                         f"(尝试 {attempt + 1}): {str(e)}")
            print(error_msg)

            if attempt == max_retries:
                raise ServiceError(f"页面 {url} 处理失败: {e}") from e
            else:
                print("等待 2 秒后重试...")
                await asyncio.sleep(2)

    return None
