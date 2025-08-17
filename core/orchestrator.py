# @Time: 2024-07-30 18:00:00
# @Author: Yang208115
# @File: orchestrator.py
# @Desc: 协调单页和批量下载流程，管理浏览器实例和任务分发。
"""模块名称：orchestrator
主要功能：协调单页和批量下载流程，管理浏览器实例和任务分发。
"""

import asyncio
import os
from urllib.parse import urlsplit

from bs4 import BeautifulSoup
from playwright.async_api import Browser, async_playwright

from utils import file_io

from . import scraper, services
from .translator import translate_and_save
import glob


async def _process_page_for_batch(link: str, browser: Browser, output_dir: str):
    """在批量模式下并发处理单个页面。

    Args:
        link (str): 要处理的页面 URL。
        browser (Browser): Playwright 的浏览器实例。
        output_dir (str): 输出目录。
    """
    page = await browser.new_page()
    try:
        await services.process_and_save_page(link, output_dir, page)
    except Exception as e:
        print(f"处理页面 {link} 时出错: {e}")
    finally:
        await page.close()


async def single_download(url: str, output: str, enable_translate: bool = False, language: str = "zh"):
    """处理单个页面的下载和转换。

    Args:
        url (str): 要转换的 DeepWiki 页面 URL。
        output (str): 输出目录的名称。
        enable_translate (bool): 是否启用翻译功能。
    """
    print(f"正在处理单页: {url}")
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page()
        saved_file = await services.process_and_save_page(url, output, page)
        await browser.close()
        
        # 如果启用翻译功能，翻译生成的文件
        if enable_translate and saved_file:
            print("开始翻译文件...")
            # 从保存的文件路径中提取目录名
            saved_dir = os.path.dirname(saved_file)
            parent_dir = os.path.dirname(saved_dir)
            dir_name = os.path.basename(saved_dir)
            translate_output_dir = os.path.join(parent_dir, f"{dir_name}_{language}")
            os.makedirs(translate_output_dir, exist_ok=True)
            translate_and_save(saved_file, language, output_dir=translate_output_dir)


async def batch_download(url: str, output: str, zip_output: bool, enable_translate: bool = False, language: str = "zh"):
    """处理批量下载、转换和打包。

    Args:
        url (str): 要转换的 DeepWiki 页面 URL。
        output (str): 输出目录的名称。
        zip_output (bool): 是否打包成 ZIP 文件。
        enable_translate (bool): 是否启用翻译功能。
    """
    print(f"开始批量处理: {url}")
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page()
        # 开始计时页面加载
        await page.goto(url, wait_until="networkidle", timeout=120000)

        parsed_url = urlsplit(url)
        path_parts = [p for p in parsed_url.path.split("/") if p]

        dir_name = ""
        if len(path_parts) >= 2:
            dir_name = f"{path_parts[0]}_{path_parts[1]}"
        else:
            content = await page.content()
            soup = BeautifulSoup(content, "html.parser")
            title_element = soup.find("h1") or soup.find("title")
            dir_name = title_element.get_text(strip=True) if title_element else "Untitled"

        output_dir = os.path.join(output, dir_name)
        os.makedirs(output_dir, exist_ok=True)

        ul_xpath = "/html/body/div/div[2]/div/div/div[1]/div/ul"
        readme_content = await scraper.scrape_ul_as_markdown(page, ul_xpath)
        if readme_content:
            readme_path = os.path.join(output_dir, "README.md")
            file_io.write_file(readme_content, readme_path)

        subpage_links = await scraper.get_all_subpage_links(url, page)
        all_links = [url] + subpage_links
        print("-----------------------------")
        print(f"共找到 {len(all_links)} 个页面需要处理（包括主页面）。")
        print("页面列表：")
        for link in all_links:
            print(link)
        print("-----------------------------")

        tasks = [_process_page_for_batch(link, browser, output_dir) for link in all_links]
        await asyncio.gather(*tasks)

        await browser.close()
        
        # 如果启用翻译功能，翻译所有生成的markdown文件
        if enable_translate:
            print("开始翻译所有文件...")
            translate_output_dir = os.path.join(output, f"{dir_name}_{language}")
            os.makedirs(translate_output_dir, exist_ok=True)
            _translate_directory_files(output_dir, translate_output_dir, language)

        if zip_output:
            if enable_translate:
                # 如果启用了翻译，打包翻译后的目录
                zip_path_base = os.path.join(output, f"{dir_name}_{language}")
                file_io.zip_directory(translate_output_dir, zip_path_base)
                print(f"\n批量处理和翻译完成，翻译文件已打包到: {zip_path_base}.zip")
            else:
                zip_path_base = os.path.join(output, dir_name)
                file_io.zip_directory(output_dir, zip_path_base)
                print(f"\n批量处理完成，文件已打包到: {zip_path_base}.zip")
        else:
            if enable_translate:
                print(f"\n批量处理和翻译完成，原文件保存到: {output_dir}")
                print(f"翻译文件保存到: {translate_output_dir}")
            else:
                print(f"\n批量处理完成，文件已保存到目录: {output_dir}")


def _translate_directory_files(directory: str, translate_output_dir: str, language: str = "zh"):
    """翻译目录中所有的markdown文件。

    Args:
        directory (str): 要翻译文件的目录路径。
        translate_output_dir (str): 翻译文件的输出目录路径。
    """
    # 查找目录中所有的.md文件
    md_files = glob.glob(os.path.join(directory, "*.md"))
    
    if not md_files:
        print("未找到需要翻译的markdown文件。")
        return
    
    print(f"找到 {len(md_files)} 个markdown文件需要翻译。")
    
    for md_file in md_files:
        try:
            print(f"正在翻译: {os.path.basename(md_file)}")
            translate_and_save(md_file, language, output_dir=translate_output_dir)
        except Exception as e:
            print(f"翻译文件 {md_file} 时出错: {e}")
    
    print("所有文件翻译完成。")
