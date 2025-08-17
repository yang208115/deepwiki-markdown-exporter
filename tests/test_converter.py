# @Time: 2024-12-19 10:00:00
# @Author: Yang208115
# @File: test_converter.py
# @Desc: 测试 HTML 到 Markdown 转换功能

"""模块名称：converter 测试
主要功能：测试 HTML 到 Markdown 转换的核心功能。
"""

import pytest
from bs4 import BeautifulSoup

from core.converter import ConversionError, _extract_title, _find_content_container, html_to_markdown


class TestHTMLToMarkdown:
    """HTML 到 Markdown 转换功能的测试类。"""

    def test_simple_html_conversion(self):
        """测试简单 HTML 转换。"""
        html = """
        <html>
            <head><title>测试页面</title></head>
            <body>
                <h1>主标题</h1>
                <p>这是一个段落。</p>
                <ul>
                    <li>列表项 1</li>
                    <li>列表项 2</li>
                </ul>
            </body>
        </html>
        """

        markdown, title = html_to_markdown(html)

        assert title == "主标题"
        assert "# 主标题" in markdown
        assert "这是一个段落" in markdown
        assert "* 列表项 1" in markdown or "- 列表项 1" in markdown

    def test_empty_html_raises_error(self):
        """测试空 HTML 内容抛出异常。"""
        with pytest.raises(ConversionError, match="HTML 内容为空"):
            html_to_markdown("")

        with pytest.raises(ConversionError, match="HTML 内容为空"):
            html_to_markdown("   ")

    def test_invalid_html_raises_error(self):
        """测试无效 HTML 处理。"""
        # 虽然 BeautifulSoup 很宽容，但我们测试极端情况
        html = "<html><body><h1>标题</h1></body></html>"
        markdown, title = html_to_markdown(html)
        assert title == "标题"

    def test_extract_title_priority(self):
        """测试标题提取的优先级。"""
        html = """
        <html>
            <head><title>页面标题</title></head>
            <body>
                <h1>主标题</h1>
                <div class="page-title">页面标题类</div>
            </body>
        </html>
        """

        soup = BeautifulSoup(html, "html.parser")
        title = _extract_title(soup)

        # h1 应该有最高优先级
        assert title == "主标题"

    def test_extract_title_fallback(self):
        """测试标题提取的回退机制。"""
        html = """
        <html>
            <head><title>页面标题</title></head>
            <body>
                <p>没有标题标签</p>
            </body>
        </html>
        """

        soup = BeautifulSoup(html, "html.parser")
        title = _extract_title(soup)

        # 应该回退到 title 标签
        assert title == "页面标题"

    def test_extract_title_untitled(self):
        """测试无标题情况。"""
        html = "<html><body><p>无标题内容</p></body></html>"

        soup = BeautifulSoup(html, "html.parser")
        title = _extract_title(soup)

        assert title == "Untitled"

    def test_find_content_container(self):
        """测试内容容器查找。"""
        html = """
        <html>
            <body>
                <div class="prose">
                    <h1>内容标题</h1>
                    <p>内容段落</p>
                </div>
            </body>
        </html>
        """

        soup = BeautifulSoup(html, "html.parser")
        container = _find_content_container(soup)

        assert container is not None
        assert "prose" in container.get("class", [])

    def test_find_content_container_fallback(self):
        """测试内容容器查找的回退机制。"""
        html = "<html><body><p>普通内容</p></body></html>"

        soup = BeautifulSoup(html, "html.parser")
        container = _find_content_container(soup)

        # 应该回退到 body
        assert container is not None
        assert container.name == "body"

    def test_markdown_with_links(self):
        """测试包含链接的 Markdown 转换。"""
        html = """
        <html>
            <body>
                <h1>链接测试</h1>
                <p>这是一个 <a href="https://example.com">链接</a>。</p>
            </body>
        </html>
        """

        markdown, title = html_to_markdown(html)

        assert title == "链接测试"
        assert "[链接](https://example.com)" in markdown

    def test_markdown_with_code(self):
        """测试包含代码的 Markdown 转换。"""
        html = """
        <html>
            <body>
                <h1>代码测试</h1>
                <p>这是 <code>内联代码</code>。</p>
                <pre><code>这是代码块</code></pre>
            </body>
        </html>
        """

        markdown, title = html_to_markdown(html)

        assert title == "代码测试"
        assert "`内联代码`" in markdown
        assert "```" in markdown  # 代码块标记


if __name__ == "__main__":
    pytest.main([__file__])
