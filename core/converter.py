# @Time: 2024-07-30 18:00:00
# @Author: Yang208115
# @File: converter.py
# @Desc: 将 HTML 内容转换为 Markdown 格式。
"""模块名称：converter
主要功能：将 HTML 内容转换为 Markdown。
"""

from typing import Optional, Tuple

from bs4 import BeautifulSoup
from markdownify import markdownify as md

from utils import mermaid_processor


class ConversionError(Exception):
    """HTML 转换过程中的自定义异常。"""

    pass


def html_to_markdown(html_content: str) -> Tuple[str, str]:
    """将 HTML 字符串转换为 Markdown 格式。

    Args:
        html_content (str): 包含页面内容的 HTML 字符串。

    Returns:
        Tuple[str, str]: (markdown_content, title) - Markdown 内容和页面标题。

    Raises:
        ConversionError: 当 HTML 内容无效或转换失败时抛出。
    """
    if not html_content or not html_content.strip():
        raise ConversionError("HTML 内容为空")

    try:
        soup = BeautifulSoup(html_content, "html.parser")
    except Exception as e:
        raise ConversionError(f"解析 HTML 内容失败: {e}") from e

    # 提取页面标题
    title = _extract_title(soup)

    # 查找内容容器
    content_container = _find_content_container(soup)

    if not content_container:
        print("警告：未找到有效的内容容器，返回空内容")
        return "", title

    try:
        # 转换为 Markdown
        markdown_content = md(
            str(content_container),
            heading_style="ATX",
            strip=["script", "style"],  # 移除脚本和样式标签
        )

        # 修复 Mermaid 格式
        markdown_content = mermaid_processor.fix_mermaid_formatting(markdown_content)

        return markdown_content.strip(), title

    except Exception as e:
        raise ConversionError(f"转换为 Markdown 失败: {e}") from e


def _extract_title(soup: BeautifulSoup) -> str:
    """从 BeautifulSoup 对象中提取页面标题。

    Args:
        soup (BeautifulSoup): 解析后的 HTML 文档。

    Returns:
        str: 页面标题，如果未找到则返回 "Untitled"。
    """
    # 按优先级查找标题
    title_selectors = ["h1", "title", '[data-testid="page-title"]', ".page-title", ".title"]

    for selector in title_selectors:
        title_element = soup.select_one(selector)
        if title_element:
            title = title_element.get_text(strip=True)
            if title:
                return title

    return "Untitled"


def _find_content_container(soup: BeautifulSoup) -> Optional[BeautifulSoup]:
    """查找页面的主要内容容器。

    Args:
        soup (BeautifulSoup): 解析后的 HTML 文档。

    Returns:
        Optional[BeautifulSoup]: 内容容器元素，如果未找到则返回 None。
    """
    # 按优先级查找内容容器
    content_selectors = [
        "div[data-v-03b71258].prose",
        ".prose-custom",
        ".prose",
        "main",
        ".main-content",
        ".content",
        "article",
        ".article-content",
    ]

    for selector in content_selectors:
        container = soup.select_one(selector)
        if container:
            return container

    # 如果都没找到，返回 body
    return soup.body
