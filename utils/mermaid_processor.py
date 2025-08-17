# @Time: 2024-07-29 15:10:02
# @Author: Yang208115
# @File: mermaid_processor.py
# @Desc: 处理 Mermaid 图表的提取、转换和格式修复。
"""模块名称：mermaid_processor
主要功能：处理 Mermaid 图表的提取、转换和格式修复。
"""

import re
import os
from bs4 import BeautifulSoup
from playwright.async_api import Page


async def convert_svg_to_mermaid_via_js(page: Page):
    """使用 Playwright 执行 JavaScript，将页面中的 SVG 转换为 Mermaid 代码块。

    根据 SVG 的 aria-roledescription 或 class 属性自动判断图表类型。

    Args:
        page: Playwright 的 Page 对象。
    """
    js_file_path = os.path.join(os.path.dirname(__file__), '..', 'static', 'converter.js')
    try:
        with open(js_file_path, 'r', encoding='utf-8') as f:
            js_code = f.read()

        await page.evaluate(f"""
            (async () => {{
                {js_code}

                const svgs = document.querySelectorAll('svg[id^="mermaid-"]');

                for (const svg of svgs) {{
                    let mermaidText = null;
                    const diagramTypeDesc = svg.getAttribute('aria-roledescription');
                    const diagramClass = svg.getAttribute('class');

                    if (diagramTypeDesc && diagramTypeDesc.includes('flowchart')) {{
                        mermaidText = convertFlowchartSvgToMermaidText(svg);
                    }} else if (diagramTypeDesc && diagramTypeDesc.includes('class')) {{
                        mermaidText = convertClassDiagramSvgToMermaidText(svg);
                    }} else if (diagramTypeDesc && diagramTypeDesc.includes('sequence')) {{
                        mermaidText = convertSequenceDiagramSvgToMermaidText(svg);
                    }} else if (diagramTypeDesc && diagramTypeDesc.includes('stateDiagram')) {{
                        mermaidText = convertStateDiagramSvgToMermaidText(svg);
                    }} else if (diagramClass && diagramClass.includes('flowchart')) {{
                        mermaidText = convertFlowchartSvgToMermaidText(svg);
                    }} else if (diagramClass &&
                               (diagramClass.includes('classDiagram') || diagramClass.includes('class'))) {{
                        mermaidText = convertClassDiagramSvgToMermaidText(svg);
                    }} else if (diagramClass &&
                               (diagramClass.includes('sequenceDiagram') || diagramClass.includes('sequence'))) {{
                        mermaidText = convertSequenceDiagramSvgToMermaidText(svg);
                    }} else if (diagramClass &&
                               (diagramClass.includes('statediagram') || diagramClass.includes('stateDiagram'))) {{
                        mermaidText = convertStateDiagramSvgToMermaidText(svg);
                    }} else {{
                        console.warn("Could not determine diagram type for SVG:", svg.id);
                    }}

                    if (mermaidText) {{
                        const pre = document.createElement('pre');
                        const code = document.createElement('code');
                        code.className = 'language-mermaid';
                        code.textContent = mermaidText.replace(/```mermaid\\n/g, '').replace(/\\n```/g, '').trim();
                        pre.appendChild(code);
                        svg.parentNode.replaceChild(pre, svg);
                    }}
                }}
            }})();
        """)
        print("已使用 JavaScript 将 SVG 动态转换为 Mermaid 代码块。")
    except FileNotFoundError:
        print(f"错误: 未找到 JavaScript 文件 at {js_file_path}")
    except Exception as e:
        print(f"执行 JavaScript 转换时出错: {e}")


def fix_mermaid_formatting(markdown_content: str) -> str:
    """修复 Markdown 中的 Mermaid 格式问题。

    Args:
        markdown_content (str): 原始 Markdown 内容。

    Returns:
        str: 修复后的 Markdown 内容。
    """
    markdown_content = re.sub(r'flowchartTD', 'flowchart TD', markdown_content)

    # A more robust regex to find and clean mermaid blocks

    def clean_and_format_mermaid_block(match):
        content = match.group(1).strip()
        # Clean node names like START_0 -> START
        content = re.sub(r'([A-Z_]+)_\d+', r'\1', content)
        return f"```mermaid\n{content}\n```"

    mermaid_pattern = r'```mermaid\s*\n([\s\S]*?)\s*```'
    markdown_content = re.sub(mermaid_pattern, clean_and_format_mermaid_block, markdown_content, flags=re.DOTALL)

    # Fix incorrectly split blocks
    pattern = r'```\s*\n\s*```\s*\n([^`]+)```\s*\n\s*```'

    def fix_split_block(match):
        content = match.group(1).strip()
        mermaid_keywords = ['flowchart', 'graph', 'sequenceDiagram', 'classDiagram', 'stateDiagram']
        if any(keyword in content for keyword in mermaid_keywords):
            content = re.sub(r'([A-Z_]+)_\d+', r'\1', content)
            return f'```mermaid\n{content}\n```'
        return match.group(0)

    markdown_content = re.sub(pattern, fix_split_block, markdown_content)

    return markdown_content
