# Surge 模块同步

工作分支为 `surge-module-sync`。本目录只使用公开上游，不读取设备配置。主分支保持独立。

- `sources.json` 记录上游路径，前缀为 https://raw.githubusercontent.com/ 。`lock.json` 保存文件指纹、模块名称、跟踪方式及规则和参数指纹。
- `mirror` 在 `modules/` 保留原始模块。wetalk 和 pdd 来自本仓库 main 分支。appleflow 采用 MIT，awa、mail 和 script-hub 的上游提供 GPLv3，原许可分别保存在 `licenses/` 同名文件。保留原作者和原有外部引用。
- `track` 仅跟踪公开版本指纹，不发布源码。包括淘宝、PingMe、DNS、TG、WeTalk 自动助手、B 站和两套 Paperclip。需要分别核实再分发条件后再考虑转为镜像。
- 仅跟踪 sgmodule 文件。外部 JS、规则订阅和图标仍由原作者维护。指纹相同只说明模块文件未变。

在本目录使用 Python 3.10 或更高版本运行 `python3 -B test_sync.py` 和 `python3 -B sync.py`。输出 blocked 时保留该项原版本并返回非零状态，其余成功项目可独立更新。镜像遇到本地内容变化、上游改名、许可变化、非注释内容或参数声明变化时，需要人工核对。不会执行上游脚本。此检查不模拟 Surge 运行时，也不覆盖所有模块间冲突。

请勿直接修改生成的镜像。如需自定义功能，请单独维护补丁及测试。不要把密钥、设备导出、订阅参数或登录信息提交到这里。
