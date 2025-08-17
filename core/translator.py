# @Time: 2024-07-31 10:00:00
# @Author: Yang208115
# @File: translator.py
# @Desc: 使用 OpenAI API 翻译文件内容。

"""模块名称：translator
主要功能：提供调用 OpenAI API 进行文本翻译的功能。
"""

import os
from typing import Optional

from openai import OpenAI

from config import API_KEY, BASE_URL, DEFAULT_MODEL, MAX_RETRIES, REQUEST_TIMEOUT


class TranslationError(Exception):
    """翻译过程中的自定义异常。"""

    pass


def _get_openai_client() -> OpenAI:
    """获取配置好的 OpenAI 客户端。

    Returns:
        OpenAI: 配置好的 OpenAI 客户端实例。

    Raises:
        TranslationError: 当 API 密钥未配置时抛出。
    """
    if not API_KEY:
        raise TranslationError(
            "错误：请设置环境变量 OPENAI_API_KEY。\n" "例如：export OPENAI_API_KEY='your-api-key-here'"
        )

    return OpenAI(
        api_key=API_KEY,
        base_url=BASE_URL,
        timeout=REQUEST_TIMEOUT,
        max_retries=MAX_RETRIES,
    )


def translate_file(filepath: str, target_language: str = "中文", model: Optional[str] = None) -> str:
    """读取文件内容，调用 OpenAI API 进行翻译，并返回翻译结果。

    Args:
        filepath (str): 要翻译的文件的完整路径。
        target_language (str, optional): 目标翻译语言。默认为 "中文"。
        model (Optional[str], optional): 使用的模型名称。默认使用配置中的模型。

    Returns:
        str: 翻译后的文本内容。

    Raises:
        FileNotFoundError: 如果指定的文件路径不存在。
        TranslationError: 如果翻译过程中发生错误。
    """
    if not os.path.exists(filepath):
        raise FileNotFoundError(f"错误：找不到文件 {filepath}")

    try:
        with open(filepath, "r", encoding="utf-8") as f:
            content = f.read()
    except UnicodeDecodeError as e:
        raise TranslationError(f"读取文件 {filepath} 时编码错误: {e}")

    if not content.strip():
        raise TranslationError(f"文件 {filepath} 内容为空")

    print(f"正在将文件 {os.path.basename(filepath)} 翻译成 {target_language}...")

    try:
        client = _get_openai_client()
        response = client.chat.completions.create(
            model=model or DEFAULT_MODEL,
            messages=[
                {
                    "role": "system",
                    "content": (
                        f"你是一个专业的翻译引擎，请将以下文本翻译成{target_language}。"
                        "保持原文的格式和结构，包括 Markdown 语法。"
                    ),
                },
                {"role": "user", "content": content},
            ],
            temperature=0.3,  # 降低随机性以获得更一致的翻译
        )

        if not response.choices or not response.choices[0].message.content:
            raise TranslationError("API 返回了空的翻译结果")

        translated_text = response.choices[0].message.content
        print("翻译成功！")
        return translated_text

    except Exception as e:
        error_msg = f"调用 OpenAI API 时发生错误: {e}"
        print(error_msg)
        raise TranslationError(error_msg) from e


def save_translated_file(content: str, original_filepath: str, target_language: str, output_dir: str = None) -> str:
    """将翻译后的内容保存到新文件。

    新文件名将在原文件名的基础上添加 `_translated_to_{语言}` 后缀。

    Args:
        content (str): 翻译后的文本内容。
        original_filepath (str): 原始文件的路径。
        target_language (str): 目标语言。
        output_dir (str, optional): 输出目录。如果不指定，则保存在原文件目录。

    Returns:
        str: 保存的新文件路径。

    Raises:
        TranslationError: 如果保存文件时发生错误。
    """
    base, ext = os.path.splitext(original_filepath)
    filename = os.path.basename(base)
    
    if output_dir:
        # 如果指定了输出目录，将翻译文件保存到该目录（保持原文件名）
        new_filepath = os.path.join(output_dir, f"{filename}{ext}")
    else:
        # 否则保存在原文件目录，添加语言后缀
        clean_language = "".join(c for c in target_language if c.isalnum() or c in (" ", "_")).strip()
        new_filepath = f"{base}_translated_to_{clean_language}{ext}"

    try:
        # 确保目录存在
        os.makedirs(os.path.dirname(new_filepath), exist_ok=True)

        with open(new_filepath, "w", encoding="utf-8") as f:
            f.write(content)

        print(f"翻译文件已保存到: {new_filepath}")
        return new_filepath

    except Exception as e:
        error_msg = f"保存翻译文件时发生错误: {e}"
        print(error_msg)
        raise TranslationError(error_msg) from e


def translate_and_save(filepath: str, target_language: str = "中文", model: Optional[str] = None, output_dir: str = None) -> Optional[str]:
    """翻译文件并保存结果的便捷函数。

    Args:
        filepath (str): 要翻译的文件路径。
        target_language (str, optional): 目标语言。默认为 "中文"。
        model (Optional[str], optional): 使用的模型名称。
        output_dir (str, optional): 输出目录。如果不指定，则保存在原文件目录。

    Returns:
        Optional[str]: 成功时返回保存的文件路径，失败时返回 None。
    """
    try:
        translated_content = translate_file(filepath, target_language, model)
        saved_path = save_translated_file(translated_content, filepath, target_language, output_dir)
        return saved_path
    except (FileNotFoundError, TranslationError) as e:
        print(f"翻译失败: {e}")
        return None
    except Exception as e:
        print(f"翻译过程中发生未知错误: {e}")
        return None


if __name__ == "__main__":
    # 使用示例
    import sys

    if len(sys.argv) < 2:
        print("使用方法: python translator.py <文件路径> [目标语言] [模型名称]")
        print("示例: python translator.py example.md 英文 gpt-4")
        sys.exit(1)

    file_path = sys.argv[1]
    target_lang = sys.argv[2] if len(sys.argv) > 2 else "中文"
    model_name = sys.argv[3] if len(sys.argv) > 3 else None

    result = translate_and_save(file_path, target_lang, model_name)
    if result:
        print(f"\n翻译完成！文件已保存到: {result}")
    else:
        print("\n翻译失败，请检查错误信息。")
        sys.exit(1)
