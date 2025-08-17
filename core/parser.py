# @Time: 2024-07-31 10:00:00
# @Author: Yang208115
# @File: parser.py
# @Desc: 负责将 HTML 内容解析并转换为 Markdown 格式。

"""模块名称：Parser
主要功能：提供 HTML 到 Markdown 的转换功能。
"""

from markdownify import markdownify as md


def parse_html_to_markdown(html_content: str) -> str:
    """将 HTML 字符串转换为 Markdown 格式。

    Args:
        html_content (str): 要转换的 HTML 内容。

    Returns:
        str: 转换后的 Markdown 文本。
    """
    # 使用 markdownify 库进行转换，可以根据需要添加更多选项
    markdown_text = md(html_content, heading_style="ATX")
    return markdown_text
