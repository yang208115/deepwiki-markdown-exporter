# @Time: 2024-07-29 15:10:02
# @Author: Yang208115
# @File: file_io.py
# @Desc: 处理文件输入输出操作

"""模块名称：file_io
主要功能：处理文件输入输出操作
"""
import os
import shutil


def save_markdown(content: str, title: str, directory: str = '.'):
    """将 Markdown 内容保存到文件。
    Args:
        content (str): Markdown 内容。
        title (str): 文件标题。
        directory (str, optional): 保存目录。默认为当前目录。
    """
    # 清理文件名
    filename = "".join(c for c in title if c.isalnum() or c in (' ', '_')).rstrip()
    filepath = os.path.join(directory, f"{filename}.md")
    os.makedirs(directory, exist_ok=True)
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)
    print(f"页面已保存到: {filepath}")
    return filepath



def zip_directory(dir_path: str, output_filename: str):
    """将指定目录压缩成 ZIP 文件，并清理原目录。

    Args:
        dir_path (str): 需要压缩的目录路径。
        output_filename (str): 输出的 ZIP 文件名(不含 .zip 后缀)。
    """
    zip_filepath = f"{output_filename}.zip"
    # 使用 shutil 可以更方便地处理整个目录的压缩
    print(f"正在打包目录: {dir_path}")
    shutil.make_archive(output_filename, 'zip', dir_path)
    # 清理临时文件夹
    print(f"正在清理临时文件目录: {dir_path}")
    shutil.rmtree(dir_path)
    print(f"\n批量处理完成，文件已保存到: {zip_filepath}")


def write_file(content: str, file_path: str):
    """将内容写入指定的文件路径。

    如果目录不存在，会自动创建。

    Args:
        content (str): 要写入文件的字符串内容。
        file_path (str): 完整的文件保存路径。
    """
    directory = os.path.dirname(file_path)
    os.makedirs(directory, exist_ok=True)
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
    print(f"文件已保存到: {file_path}")
