# @Time: 2024-07-30 18:00:00
# @Author: Yang208115
# @File: scraper.py
# @Desc: 负责使用 Playwright 从网页抓取原始数据。
"""模块名称：scraper
主要功能：负责使用 Playwright 从网页抓取原始数据。
"""

from urllib.parse import urljoin, urlsplit

from bs4 import BeautifulSoup
from playwright.async_api import Page


async def get_all_subpage_links(url: str, page: Page) -> list[str]:
    """获取页面上所有指向同一仓库下其他页面的链接。

    Args:
        url (str): 原始页面 URL，用于构建绝对链接。
        page (Page): Playwright 的 Page 对象。

    Returns:
        list[str]: 包含所有子页面绝对链接的列表。
    """
    content = await page.content()
    soup = BeautifulSoup(content, "html.parser")

    parsed_url = urlsplit(url)
    base_url = f"{parsed_url.scheme}://{parsed_url.netloc}"

    path_parts = [p for p in parsed_url.path.split("/") if p]
    if len(path_parts) < 2:
        print(f"警告：URL '{url}' 不符合 'user/repo' 结构，无法确定仓库范围，将不会抓取任何子页面。")
        return []

    repo_path_prefix = f"/{path_parts[0]}/{path_parts[1]}"
    links = set()

    for a_tag in soup.find_all("a", href=True):
        href = a_tag["href"]
        full_url = urljoin(base_url, href)

        if full_url.startswith(base_url) and urlsplit(full_url).path.startswith(repo_path_prefix) and full_url != url:
            links.add(full_url)

    return list(links)


async def scrape_ul_as_markdown(page: Page, xpath: str) -> str:
    """根据 XPath 抓取 ul 列表，并将其转换为 Markdown 格式的无序列表。

    Args:
        page (Page): Playwright 的 Page 对象。
        xpath (str): 要抓取的 ul 元素的 XPath。

    Returns:
        str: Markdown 格式的无序列表字符串。
    """
    ul_element = page.locator(f"xpath={xpath}")
    if not await ul_element.is_visible():
        print(f"警告：在 XPath '{xpath}' 处未找到可见的 ul 元素。")
        return ""

    inner_html = await ul_element.inner_html()
    soup = BeautifulSoup(inner_html, "html.parser")

    markdown_lines = []
    for li in soup.find_all("li"):
        a_tag = li.find("a")
        if a_tag and a_tag.has_attr("href"):
            link_text = a_tag.get_text(strip=True)
            link_href = a_tag["href"]
            # 处理链接路径，去掉数字前缀并只保留文件名
            import re
            # 提取路径中最后一个部分，去掉数字前缀
            path_parts = link_href.split('/')
            if path_parts:
                filename = path_parts[-1]
                # 去掉数字前缀（如 "1-overview" -> "overview"）
                filename = re.sub(r'^[0-9]+\.?[0-9]*-', '', filename)
                markdown_lines.append(f"- [{link_text}]({filename})")
            else:
                markdown_lines.append(f"- [{link_text}]({link_href})")
        else:
            markdown_lines.append(f"- {li.get_text(strip=True)}")

    return "\n".join(markdown_lines)
