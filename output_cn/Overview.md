# 概述

相关源文件

* [CHANGELOG.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/CHANGELOG.md)
* [README.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/README.md)
* [bmad-core/data/bmad-kb.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/bmad-core/data/bmad-kb.md)
* [dist/agents/dev.txt](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/dist/agents/dev.txt)
* [docs/enhanced-ide-development-workflow.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/docs/enhanced-ide-development-workflow.md)
* [docs/user-guide.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/docs/user-guide.md)
* [docs/working-in-the-brownfield.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/docs/working-in-the-brownfield.md)
* [package-lock.json](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/package-lock.json)
* [package.json](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/package.json)
* [tools/installer/bin/bmad.js](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/tools/installer/bin/bmad.js)
* [tools/installer/config/install.config.yaml](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/tools/installer/config/install.config.yaml)
* [tools/installer/lib/ide-setup.js](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/tools/installer/lib/ide-setup.js)
* [tools/installer/lib/installer.js](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/tools/installer/lib/installer.js)
* [tools/installer/package.json](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/tools/installer/package.json)
* [tools/upgraders/v3-to-v4-upgrader.js](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/tools/upgraders/v3-to-v4-upgrader.js)

本文档全面概述了 BMad-Method 框架，这是一个为敏捷开发工作流设计的通用 AI 代理系统。BMad-Method 将专业 AI 代理与结构化开发流程相结合，以实现跨多个领域的 AI 辅助规划、架构设计和代码实现。

有关详细安装过程，请参阅[安装](/bmad-code-org/BMAD-METHOD/2.1-installation)。有关特定开发工作流，请参阅[开发工作流](/bmad-code-org/BMAD-METHOD/3.1-development-workflow)。有关使用领域特定功能扩展系统的信息，请参阅[扩展包](/bmad-code-org/BMAD-METHOD/5-expansion-packs)。

## 系统目的和架构

BMad-Method 实现了两阶段开发方法，将规划与实施分离，以优化 AI 效率并降低成本。该系统为敏捷开发团队中的每个角色提供专业 AI 代理，并由全面的构建和分发基础设施支持。

### 核心系统架构

```mermaid
flowchart TD

PlanningAgents["PM, Architect, UX<br>Web UI Optimized"]
DevAgents["SM, Dev, QA<br>IDE Optimized"]
MetaAgents["bmad-orchestrator<br>bmad-master"]
CLI["bmad CLI<br>tools/cli.js"]
CoreAgents["bmad-core/<br>agents/, tasks/, templates/"]
Config["core-config.yaml<br>Configuration System"]
Installer["tools/installer/lib/installer.js<br>Installation Engine"]
IdeSetup["tools/installer/lib/ide-setup.js<br>IDE Integration"]
FileManager["tools/installer/lib/file-manager.js<br>File Operations"]
WebBundles["dist/teams/, dist/agents/<br>Web AI Platforms"]
IdeIntegration["IDE Rules/Commands<br>Cursor, Claude, VS Code"]
NPMPackage["NPM Distribution<br>package.json"]
ExpansionPacks["expansion-packs/<br>Domain Extensions"]
Templates["Templates & Tasks<br>Reusable Resources"]

CLI --> Installer
CoreAgents --> WebBundles
CoreAgents --> IdeIntegration
ExpansionPacks --> WebBundles
Templates --> CoreAgents

subgraph subGraph4 ["Extension System"]
    ExpansionPacks
    Templates
end

subgraph subGraph2 ["Distribution Targets"]
    WebBundles
    IdeIntegration
    NPMPackage
end

subgraph subGraph1 ["Installation System"]
    Installer
    IdeSetup
    FileManager
    Installer --> IdeSetup
    Installer --> FileManager
end

subgraph subGraph0 ["Core Framework"]
    CLI
    CoreAgents
    Config
    Config --> CoreAgents
end

subgraph subGraph3 ["Agent System"]
    PlanningAgents
    DevAgents
    MetaAgents
    PlanningAgents --> DevAgents
    MetaAgents --> PlanningAgents
end
```

**来源：** [tools/installer/lib/installer.js25-160](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/tools/installer/lib/installer.js#L25-L160) [package.json1-81](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/package.json#L1-L81) [bmad-core/data/bmad-kb.md1-50](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/bmad-core/data/bmad-kb.md#L1-L50) [README.md16-48](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/README.md#L16-L48)

### 文件系统组织

BMad-Method 代码库遵循模块化结构，将核心功能与工具和扩展分离：

```mermaid
flowchart TD

InstallerMain["tools/installer/lib/installer.js<br>Core Installation Logic"]
IdeSetupEngine["tools/installer/lib/ide-setup.js<br>IDE Configuration"]
ConfigLoader["tools/installer/lib/config-loader.js<br>Configuration Management"]
PackageJSON["package.json<br>Main Package"]
CLI["tools/cli.js<br>Entry Point"]
BmadCore["bmad-core/<br>agents/, tasks/, templates/"]
CoreConfig["bmad-core/core-config.yaml<br>System Configuration"]
KnowledgeBase["bmad-core/data/bmad-kb.md<br>Framework Documentation"]
WebBuilder["tools/builders/web-builder.js<br>Bundle Generation"]
DependencyResolver["tools/lib/dependency-resolver.js<br>Resource Resolution"]
Flattener["tools/flattener/main.js<br>Codebase Flattening"]
DistAgents["dist/agents/<br>Individual Agent Bundles"]
DistTeams["dist/teams/<br>Team Bundles"]
ExpansionDist["dist/expansion-packs/<br>Extension Bundles"]

CLI --> WebBuilder
BmadCore --> WebBuilder
WebBuilder --> DistAgents
WebBuilder --> DistTeams

subgraph Distribution ["Distribution"]
    DistAgents
    DistTeams
    ExpansionDist
end

subgraph subGraph2 ["Build System"]
    WebBuilder
    DependencyResolver
    Flattener
end

subgraph subGraph1 ["Core System"]
    BmadCore
    CoreConfig
    KnowledgeBase
    CoreConfig --> BmadCore
end

subgraph subGraph0 ["Project Root"]
    PackageJSON
    CLI
    PackageJSON --> CLI
end

subgraph Installation ["Installation"]
    InstallerMain
    IdeSetupEngine
    ConfigLoader
    InstallerMain --> IdeSetupEngine
    IdeSetupEngine --> ConfigLoader
end
```

**来源：** [tools/installer/lib/installer.js1-50](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/tools/installer/lib/installer.js#L1-L50) [tools/cli.js1-100](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/tools/cli.js#L1-L100) [bmad-core/core-config.yaml](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/bmad-core/core-config.yaml) [package.json5-9](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/package.json#L5-L9)

## 核心组件

### 代理系统

该框架提供了根据其操作上下文和职责分为不同类别的专业 AI 代理：

| 代理类型 | 代理 | 上下文 | 目的 |
| --- | --- | --- | --- |
| 规划 | `analyst`, `pm`, `architect`, `ux` | Web UI | 大规模上下文规划和文档 |
| 开发 | `sm`, `dev`, `qa` | IDE | 专注于实现和审查 |
| 元 | `bmad-orchestrator`, `bmad-master` | 通用 | 跨代理协调和回退 |

**来源：** [bmad-core/agents/](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/bmad-core/agents/) [bmad-core/data/bmad-kb.md150-180](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/bmad-core/data/bmad-kb.md#L150-L180)

### 安装和配置系统

安装系统实现了复杂的状态检测和升级机制：

```mermaid
flowchart TD

InstallEntry["npx bmad-method install<br>tools/installer/bin/bmad.js"]
StateDetector["detectInstallationState<br>installer.js:162-223"]
CleanInstall["performFreshInstall<br>installer.js:225-350"]
V4Update["handleExistingV4Installation<br>installer.js:450-500"]
V3Upgrade["handleV3Installation<br>installer.js:600-650"]
FileManager["file-manager.js<br>copyDirectoryWithRootReplacement"]
ManifestCheck["readManifest<br>file-manager.js:800-850"]
IdeSetupProcess["ide-setup.js:35-68<br>setup method"]
CursorSetup["setupCursor<br>ide-setup.js:70-89"]
ClaudeSetup["setupClaudeCode<br>ide-setup.js:91-113"]
OtherIdes["setupWindsurf, setupTrae, etc.<br>ide-setup.js:200-400"]

StateDetector --> CleanInstall
StateDetector --> V4Update
StateDetector --> V3Upgrade
CleanInstall --> FileManager
V4Update --> ManifestCheck
FileManager --> IdeSetupProcess
IdeSetupProcess --> CursorSetup
IdeSetupProcess --> ClaudeSetup
IdeSetupProcess --> OtherIdes
```

**来源：** [tools/installer/lib/installer.js162-223](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/tools/installer/lib/installer.js#L162-L223) [tools/installer/lib/ide-setup.js35-68](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/tools/installer/lib/ide-setup.js#L35-L68) [tools/installer/lib/file-manager.js](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/tools/installer/lib/file-manager.js)

### 构建和分发系统

构建系统为不同的部署上下文生成优化的捆绑包：

```mermaid
flowchart TD

BuildTrigger["npm run build<br>package.json:11"]
CLIBuild["tools/cli.js build<br>Command Handler"]
WebBuilder["tools/builders/web-builder.js<br>WebBuilder Class"]
DependencyResolver["resolveDependencies<br>web-builder.js:200-250"]
BundleOptimizer["optimizeBundle<br>web-builder.js:300-350"]
AgentBundles["dist/agents/*.txt<br>Individual Agents"]
TeamBundles["dist/teams/*.txt<br>Team Collections"]
ExpansionBundles["dist/expansion-packs/*.txt<br>Domain Extensions"]
RootReplacement["replaceRootPlaceholders<br>web-builder.js:400-420"]
ContentOptimization["optimizeContent<br>web-builder.js:450-480"]
PathResolution["resolvePaths<br>web-builder.js:500-520"]

BuildTrigger --> CLIBuild
CLIBuild --> WebBuilder
WebBuilder --> DependencyResolver
DependencyResolver --> BundleOptimizer
BundleOptimizer --> AgentBundles
BundleOptimizer --> TeamBundles
BundleOptimizer --> ExpansionBundles
BundleOptimizer --> RootReplacement

subgraph subGraph0 ["Bundle Processing"]
    RootReplacement
    ContentOptimization
    PathResolution
    RootReplacement --> ContentOptimization
    ContentOptimization --> PathResolution
end
```

**来源：** [tools/builders/web-builder.js](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/tools/builders/web-builder.js) [tools/cli.js50-100](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/tools/cli.js#L50-L100) [package.json10-15](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/package.json#L10-L15)

## 开发工作流架构

BMad-Method 实现了文档驱动的开发方法，并具有清晰的阶段划分：

### 阶段转换架构

```mermaid
sequenceDiagram
  participant User
  participant Web AI Platform
  participant PM/Architect/UX
  participant IDE Environment
  participant SM/Dev/QA
  participant Project Files

  User->>Web AI Platform: Upload team bundle (dist/teams/team-fullstack.txt)
  Web AI Platform->>PM/Architect/UX: Load agent context
  User->>PM/Architect/UX: Execute planning tasks (*create-prd, *create-architecture)
  PM/Architect/UX->>User: Generate comprehensive documents
  User->>Project Files: Copy docs/prd.md, docs/architecture.md
  User->>IDE Environment: Switch to development environment
  IDE Environment->>SM/Dev/QA: Load .bmad-core agents via IDE rules
  User->>SM/Dev/QA: Execute PO sharding tasks
  SM/Dev/QA->>Project Files: Create docs/prd/epic-*.md, docs/architecture/component-*.md
  loop [Development Cycle]
    User->>SM/Dev/QA: SM creates story (create-next-story task)
    SM/Dev/QA->>Project Files: Generate docs/stories/story-*.md
    User->>SM/Dev/QA: Dev implements (develop-story command)
    SM/Dev/QA->>Project Files: Update source code, tests
    User->>SM/Dev/QA: QA reviews (review-story task)
    SM/Dev/QA->>Project Files: Add review notes, refactor code
  end
```

**来源：** [docs/user-guide.md13-127](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/docs/user-guide.md#L13-L127) [bmad-core/data/bmad-kb.md50-100](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/bmad-core/data/bmad-kb.md#L50-L100) [dist/agents/dev.txt40-90](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/dist/agents/dev.txt#L40-L90)

### 配置系统

`core-config.yaml` 系统提供了灵活的项目适应性：

| 配置区域 | 关键参数 | 目的 |
| --- | --- | --- |
| PRD 配置 | `prdVersion`, `prdSharded`, `prdShardedLocation` | 控制史诗/故事组织 |
| 架构配置 | `architectureVersion`, `architectureSharded` | 管理组件文档 |
| 开发者上下文 | `devLoadAlwaysFiles`, `devDebugLog` | 优化开发代理上下文 |
| 文件解析 | 文档位置、模式 | 映射到项目结构 |

**来源：** [bmad-core/data/bmad-kb.md179-241](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/bmad-core/data/bmad-kb.md#L179-L241) [bmad-core/core-config.yaml](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/bmad-core/core-config.yaml)

## 集成点

### IDE 集成矩阵

该系统通过标准化集成模式支持多种 IDE 环境：

| IDE | 集成文件 | 命令模式 | 设置方法 |
| --- | --- | --- | --- |
| Cursor | `.cursor/rules/*.mdc` | `@agent-name` | `ide-setup.js:70-89` 中的 `setupCursor` |
| Claude Code | `.claude/commands/BMad/agents/*.md` | `/agent-name` | `ide-setup.js:91-113` 中的 `setupClaudeCode` |
| Windsurf | `.windsurf/rules/*.md` | `@agent-name` | `ide-setup.js:203-253` 中的 `setupWindsurf` |
| GitHub Copilot | `.github/chatmodes/*.md` | 代理模式选择器 | `ide-setup.js:450-550` 中的 `setupGitHubCopilot` |

**来源：** [tools/installer/lib/ide-setup.js35-68](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/tools/installer/lib/ide-setup.js#L35-L68) [tools/installer/config/install.config.yaml10-113](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/tools/installer/config/install.config.yaml#L10-L113)

### Web 平台分发

Web 捆绑包针对不同的 AI 平台进行了优化，并具有平台特定的格式：

```mermaid
flowchart TD

CoreAgents["bmad-core/agents/*.md<br>Source Agents"]
WebBuilder["tools/builders/web-builder.js<br>Bundle Processor"]
AgentOptimization["optimizeForWeb<br>Remove IDE-specific properties"]
DependencyInclusion["includeDependencies<br>Embed referenced resources"]
FormatOptimization["formatForPlatform<br>Platform-specific formatting"]
ChatGPT["dist/agents/*.txt<br>CustomGPT Format"]
Claude["dist/agents/*.txt<br>Claude Project Format"]
Gemini["dist/agents/*.txt<br>Gemini Gem Format"]
TeamFullstack["dist/teams/team-fullstack.txt<br>Complete Development Team"]
TeamPlanning["dist/teams/team-planning.txt<br>Planning Focus Team"]
TeamDev["dist/teams/team-dev.txt<br>Implementation Focus Team"]

CoreAgents --> WebBuilder
WebBuilder --> AgentOptimization
AgentOptimization --> DependencyInclusion
DependencyInclusion --> FormatOptimization
FormatOptimization --> ChatGPT
FormatOptimization --> Claude
FormatOptimization --> Gemini
FormatOptimization --> TeamFullstack
FormatOptimization --> TeamPlanning
FormatOptimization --> TeamDev

subgraph subGraph0 ["Team Bundles"]
    TeamFullstack
    TeamPlanning
    TeamDev
end
```

**来源：** [tools/builders/web-builder.js](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/tools/builders/web-builder.js) [dist/teams/](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/dist/teams/) [dist/agents/](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/dist/agents/)

这种架构使 BMad-Method 能够跨 Web AI 平台和本地 IDE 环境无缝运行，同时通过其模块化、文档驱动的方法保持一致的代理行为和功能。

**来源：** [README.md1-50](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/README.md#L1-L50) [bmad-core/data/bmad-kb.md1-100](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/bmad-core/data/bmad-kb.md#L1-L100) [tools/installer/lib/installer.js1-100](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/tools/installer/lib/installer.js#L1-L100) [package.json1-50](https://github.com/bmad-code-org/BMAD-METHOD/blob/5d7d7c90/package.json#L1-L50)