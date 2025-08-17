# @Time: 2024-07-31 10:00:00
# @Author: Yang208115
# @File: downloader.py
# @Desc: 负责从 DeepWiki 下载单个或多个页面的 HTML 内容。

"""模块名称：Downloader
主要功能：提供异步下载 DeepWiki 页面内容的功能。
"""

import httpx


async def fetch_page(url: str) -> str | None:
    """异步获取指定 URL 的 HTML 内容。

    Args:
        url (str): 要下载的页面的 URL。

    Returns:
        str | None: 如果请求成功，则返回页面 HTML 内容；否则返回 None。
    """
    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(url)
            response.raise_for_status()  # 如果状态码不是 2xx，则引发异常
            print(f"成功获取页面：{url}")
            return response.text
        except httpx.RequestError as e:
            print(f"请求 {url} 时发生错误: {e}")
            return None
