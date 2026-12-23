-- A API de janela que o Path of Building espera, sem janela nenhuma. Escrito para o addon: o
-- motor vem da pasta do PoB instalado, só para leitura. `POB_ENGINE_USER` é uma pasta vazia do app.

local USER = os.getenv("POB_ENGINE_USER") or "."
local nop = function() end

-- Travas: nada de processo, de rede nem de arquivo gravado.
os.execute, io.popen, io.output, io.tmpfile = nil, nil, nil, nil
os.remove = function() return nil, "read-only" end
os.rename = os.remove
os.exit = nop
local open = io.open
-- Quem abre para gravar recebe um arquivo que descarta tudo, e segue sem erro.
local sink = setmetatable({}, { __index = function(t) return function() return t end end })
function io.open(path, mode)
	if mode and mode:find("[wa+]") then return sink end
	return open(path, mode)
end

for name in ([[
	RenderInit SetClearColor SetDrawLayer SetViewport SetDrawColor DrawImage DrawImageQuad DrawString
	SetWindowTitle SetForeground ConPrintf ConPrintTable ConExecute ConClear SpawnProcess OpenURL
	SetProfiling Restart Exit TakeScreenshot SetCursorPos ShowCursor SetDPIScaleOverridePercent Copy
	SetBlendMode SetWorkDir MakeDir RemoveDir AbortSubScript LaunchSubScript GetCloudProvider
	NewFileSearch NewArtHandle
]]):gmatch("%S+") do _G[name] = nop end

local function value(...)
	local values = { ... }
	return function() return unpack(values) end
end
DrawStringWidth, DrawStringCursorIndex = value(1), value(0)
GetScreenSize, GetVirtualScreenSize = value(1920, 1080), value(1920, 1080)
GetScreenScale, GetDPIScaleOverridePercent = value(1), value(1)
GetDrawColor, GetDrawLayer = value(1, 1, 1, 1), value(0, 0)
GetAsyncCount, GetCursorPos = value(0), value(0, 0)
IsKeyDown, IsSubScriptRunning = value(false), value(false)
Paste, Deflate, Inflate = value(""), value(""), value("")
GetScriptPath, GetRuntimePath, GetWorkDir = value("."), value("."), value(".")
GetUserPath = value(USER)
function GetTime() return math.floor(os.clock() * 1000) end
function StripEscapes(text)
	return (text:gsub("%^x%x%x%x%x%x%x", ""):gsub("%^%d", ""))
end

local image = { Load = nop, Unload = nop, SetLoadingPriority = nop, IsValid = value(false), ImageSize = value(1, 1) }
image.__index = image
function NewImageHandle() return setmetatable({}, image) end

function PCall(func, ...)
	local result = { pcall(func, ...) }
	if result[1] then return nil, unpack(result, 2) end
	return result[2]
end
local function chunk(name)
	return loadfile(name:match("%.lua$") and name or name .. ".lua")
end
function LoadModule(name, ...)
	local func, err = chunk(name)
	if not func then error("LoadModule " .. name .. ": " .. tostring(err)) end
	return func(...)
end
function PLoadModule(name, ...)
	local func, err = chunk(name)
	if not func then return err end
	return PCall(func, ...)
end

local callbacks, app = {}, nil
function SetCallback(name, func) callbacks[name] = func end
function GetCallback(name) return callbacks[name] end
function SetMainObject(object) app = object end
function GetMainObject() return app end
function runCallback(name, ...)
	if callbacks[name] then return callbacks[name](...) end
	if app and app[name] then return app[name](app, ...) end
end

arg = arg or {}
package.path = "./lua/?.lua;./lua/?/init.lua;" .. package.path
package.cpath = "./?.dll;" .. package.cpath
local load = require
function require(name)
	if name == "lcurl.safe" then return end
	return load(name)
end

dofile("Launch.lua")
runCallback("OnInit")
runCallback("OnFrame")
if app.promptMsg then error("startup: " .. tostring(app.promptMsg)) end
