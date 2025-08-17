# @Time: 2024-07-29 15:10:02
# @Author: Yang208115
# @File: main.py
# @Desc: 命令行工具的主入口，负责解析参数并调用核心功能。
"""模块名称：main
主要功能：命令行工具的主入口。
"""

import argparse
import asyncio
import os

from core import orchestrator


async def main_async():
    """异步主函数，处理命令行参数和程序流程。"""
    parser = argparse.ArgumentParser(description="从 DeepWiki 下载并转换页面为 Markdown。")
    parser.add_argument("url", help="要转换的 DeepWiki 页面 URL。")
    parser.add_argument("-b", "--batch", action="store_true", help="批量下载所有子页面并打包成 ZIP。")
    parser.add_argument("-o", "--output", default="output", help="输出目录的名称。")
    parser.add_argument("-z", "--zip", action="store_true", help="在批量下载后打包成 ZIP 文件。")
    parser.add_argument("-t", "--translate", action="store_true", help="启用翻译功能，将下载的文件翻译为目标语言。")
    parser.add_argument("-l", "--language", default="zh", help="设置翻译语言，默认为中文(zh)")

    args = parser.parse_args()


    if not args.url.startswith("https://deepwiki.com"):
        print("错误：URL 必须是 deepwiki.com 的链接。")
        return

    if args.batch:
        await orchestrator.batch_download(args.url, args.output, args.zip, args.translate, args.language)
    else:
        await orchestrator.single_download(args.url, args.output, args.translate, args.language)


def main():
    """程序入口。"""
    # 设置事件循环策略以兼容 Windows
    if os.name == "nt":
        asyncio.set_event_loop_policy(asyncio.WindowsProactorEventLoopPolicy())
    asyncio.run(main_async())


if __name__ == "__main__":
    main()
