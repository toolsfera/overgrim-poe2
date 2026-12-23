-- As perguntas do app ao motor. `handle` recebe e devolve JSON; a build só fica na memória.

local json = require("dkjson")
local launch = GetMainObject()
local build
--- A habilidade de maior dano da build carregada, achada uma vez só.
local strongest

local function refresh()
	build.buildFlag = true
	runCallback("OnFrame")
	if launch.promptMsg then
		local message = tostring(launch.promptMsg)
		launch.promptMsg = nil
		error(message)
	end
end

--- O dano de quem causa: o lacaio, quando a habilidade é dele.
local function damageOf(output)
	if output.Minion and (output.Minion.CombinedDPS or 0) > 0 then
		return output.Minion.CombinedDPS, "minion"
	end
	return output.CombinedDPS or 0, "you"
end
local function gain(now, before)
	if not before or before <= 0 then return 0 end
	return (now / before - 1) * 100
end

local function groups() return build.skillsTab.socketGroupList end
--- A habilidade vira a principal, como ao clicar nela no PoB, e daí saem as contas.
local function focus(index)
	build.mainSocketGroup = index
	refresh()
	return build.calcsTab:GetMiscCalculator()
end
local function measure(calc) return calc(nil, false) end

local function isSupport(gem)
	local data = gem.gemData
	return data and data.grantedEffect and data.grantedEffect.support or false
end
local function nameOf(gem)
	local name = gem.gemData and gem.gemData.name or gem.nameSpec
	return name ~= "" and name or nil
end
--- "Metadata/Items/Gems/SkillGemSummonSpectre" → "SkillGemSummonSpectre"
local function idOf(gem)
	local id = gem.gemData and (gem.gemData.gameId or gem.gemData.id) or gem.gemId
	return type(id) == "string" and id:match("[^/]+$") or nil
end

--- A habilidade ligada no grupo; nenhuma em grupo vazio ou só de reforços.
local function activeOf(group)
	if not group.enabled then return end
	for _, gem in ipairs(group.gemList) do
		if not isSupport(gem) and gem.enabled and nameOf(gem) then return gem end
	end
end

--- Uma peça pelo texto do PoB; nada quando ele não conhece a base.
local function itemFrom(text)
	local item = new("Item")
	item = item.Item and item:Item(text) or new("Item", text)
	return item.base and item or nil
end
--- As linhas da peça que o PoB guarda sem entender.
local function unreadLines(item)
	local out = {}
	for _, list in ipairs({ item.implicitModLines or {}, item.explicitModLines or {} }) do
		for _, line in ipairs(list) do
			if line.extra or not line.modList then table.insert(out, line.line) end
		end
	end
	return out
end
--- A habilidade que a peça concede guarda os reforços pelo exemplar. A peça nova herda os da antiga,
--- senão a troca por uma igual já custaria os reforços. Devolve os grupos que passaram de dono.
local function inherit(slotName, from, to)
	local moved = {}
	for _, group in ipairs(groups()) do
		if from and group.slot == slotName and group.source == from.modSource then
			group.source = to.modSource
			table.insert(moved, group)
		end
	end
	return moved
end
--- Peças que a pessoa trocou depois de salvar a build.
local function wear(worn)
	local tab = build.itemsTab
	for _, piece in ipairs(worn or {}) do
		local slot = tab.slots[piece.slot]
		local item = slot and itemFrom(piece.text)
		if item then
			local before = tab.items[slot.selItemId]
			tab:AddItem(item, true)
			slot:SetSelItemId(item.id)
			inherit(piece.slot, before, item)
		end
		if piece.clearsOffhand then tab.slots["Weapon 2"]:SetSelItemId(0) end
	end
end

--- O grupo ligado de uma habilidade, pelo id dela no jogo.
local function findSkill(id)
	for index, group in ipairs(groups()) do
		local active = activeOf(group)
		if active and idOf(active) == id then return index, group end
	end
end
local function supportsByName()
	local out = {}
	for id, data in pairs(build.data.gems) do
		local effect = data.grantedEffect
		if effect and effect.support and not effect.legacy then out[data.name] = { id, data } end
	end
	return out
end
--- Um reforço novo, como o PoB o põe na habilidade.
local function supportGem(id, data)
	return {
		level = data.naturalMaxLevel or 1, quality = 0, count = 1, enabled = true,
		enableGlobal1 = true, enableGlobal2 = true,
		gemId = id, nameSpec = data.name, skillId = data.grantedEffectId, gemData = data,
	}
end
--- Tira `take` e põe `put` na habilidade. Devolve como desfazer; nada se o PoB não achou as gemas.
local function exchange(group, swap, supports)
	local put, slot = swap.put and supports[swap.put], nil
	for at, gem in ipairs(group.gemList) do
		if swap.take and gem.enabled and nameOf(gem) == swap.take then slot = at end
	end
	if swap.put and not put or swap.take and not slot then return end
	local saved = { unpack(group.gemList) }
	if put and slot then group.gemList[slot] = supportGem(unpack(put))
	elseif put then table.insert(group.gemList, supportGem(unpack(put)))
	else table.remove(group.gemList, slot) end
	return function()
		for at = 1, math.max(#group.gemList, #saved) do group.gemList[at] = saved[at] end
	end
end

local ops = {}

local function open(xml)
	strongest = nil
	launch.main:SetMode("BUILD", false, "addon", xml)
	runCallback("OnFrame")
	build = launch.main.modes["BUILD"]
end

--- O personagem que o PoB acabou de baixar, posto na build salva pelo próprio importador dele: é o
--- que "Import" e salvar fariam. Devolve o arquivo da build.
function ops.import(request)
	open(request.xml)
	refresh()
	build.importTab:ImportPassiveTreeAndJewels(request.character)
	build.importTab:ImportItemsAndSkills(request.character)
	refresh()
	return build:SaveDB("addon")
end

function ops.load(request)
	open(request.xml)
	-- O PoB não lista o cetro entre as armas e, ao comparar um, tira a outra mão como se fosse de duas.
	local types = build.data.weaponTypeInfo
	types.Sceptre = types.Sceptre or { oneHand = true }
	wear(request.worn)
	refresh()
	if request.swaps then
		local supports = supportsByName()
		for _, swap in ipairs(request.swaps) do
			local _, group = findSkill(swap.skill)
			if group then exchange(group, swap, supports) end
		end
		refresh()
	end
	return true
end

function ops.skills()
	local skills, best = {}, nil
	for index, group in ipairs(groups()) do
		local active = activeOf(group)
		if active then
			local calc, base = focus(index)
			local damage, owner = damageOf(base)
			local skill = { index = index, name = nameOf(active), id = idOf(active), damage = damage, owner = owner, supports = {} }
			for slot, gem in ipairs(group.gemList) do
				if isSupport(gem) and gem.enabled then
					local gives = 0
					if damage > 0 then
						gem.enabled = false
						gives = gain(damage, (damageOf(measure(calc))))
						gem.enabled = true
					end
					table.insert(skill.supports, { slot = slot, name = nameOf(gem), gain = gives })
				end
			end
			if damage > 0 and (not best or damage > best.damage) then best = skill end
			table.insert(skills, skill)
		end
	end
	local result = { level = build.characterLevel, skills = skills }
	if best then
		strongest = best.index
		-- Oferenda, maldição e aura não têm dano próprio: valem pelo que rendem à principal.
		local calc, base = focus(best.index)
		result.effectiveLife, result.life = base.TotalEHP, base.Life
		for _, skill in ipairs(skills) do
			if skill.damage <= 0 then
				local group = groups()[skill.index]
				group.enabled = false
				skill.helps = { index = best.index, gain = gain(best.damage, (damageOf(measure(calc)))) }
				group.enabled = true
			end
		end
	end
	return result
end

--- A habilidade de maior dano da build.
local function strongestIndex()
	if not strongest then
		local most = 0
		for index, group in ipairs(groups()) do
			if activeOf(group) then
				local _, output = focus(index)
				local damage = damageOf(output)
				if damage > most then strongest, most = index, damage end
			end
		end
	end
	return strongest or build.mainSocketGroup
end

--- A peça no lugar da que está em `slot`, na habilidade de maior dano; com `without`, o que se perde
--- ao ficar sem ela. `false`: o PoB não a conhece.
function ops.item(request)
	local item = itemFrom(request.text)
	if not item then return false end
	local calc, base = focus(strongestIndex())
	local list = groups()
	local main = list[build.mainSocketGroup]
	local skill = activeOf(main)
	local worn = build.itemsTab.items[build.itemsTab.slots[request.slot].selItemId]
	--- A conta com outra peça mexe na lista de habilidades da build; ela volta ao que era no fim.
	local function with(piece)
		local saved = { unpack(list) }
		local moved = piece and inherit(request.slot, worn, piece) or {}
		local done, output = pcall(calc, { repSlotName = request.slot, repItem = piece }, false)
		local kept = isValueInArray(list, main) ~= nil
		for index = 1, math.max(#list, #saved) do list[index] = saved[index] end
		for _, group in ipairs(moved) do group.source = worn.modSource end
		if not done then error(output) end
		-- A habilidade que vinha da peça antiga sai junto com ela.
		return output, kept and damageOf(output) or 0
	end
	local before, damage = base, (damageOf(base))
	local after, now = with(item)
	if request.without then
		before, damage = after, now
		after, now = with(nil)
	end
	return {
		skill = skill and nameOf(skill) or nil,
		id = skill and idOf(skill) or nil,
		damage = gain(now, damage),
		life = gain(after.TotalEHP, before.TotalEHP),
		unread = setmetatable(unreadLines(item), { __jsontype = "array" }),
	}
end

--- Cada troca de reforço sozinha: sai `take`, entra `put`. O dano é o da própria habilidade ou, se ela
--- não tem, o da mais forte; `share` põe as trocas na mesma régua. `false`: o PoB não achou as gemas.
function ops.swaps(request)
	local best = strongestIndex()
	local _, top = focus(best)
	local most = damageOf(top)
	local supports = supportsByName()
	local out = {}
	for number, swap in ipairs(request.swaps) do
		out[number] = false
		local index, group = findSkill(swap.skill)
		if group then
			local calc, base = focus(index)
			local own = damageOf(base) > 0
			if not own then calc, base = focus(best) end
			local before = damageOf(base)
			local undo = exchange(group, swap, supports)
			if undo then
				local done, output = pcall(measure, calc)
				undo()
				if done then
					local now = damageOf(output)
					out[number] = {
						damage = gain(now, before),
						life = gain(output.TotalEHP, base.TotalEHP),
						share = most > 0 and (now - before) / most * 100 or 0,
						own = own,
					}
				end
			end
		end
	end
	return out
end

--- Cada reforço que a habilidade aceita, no lugar do que está em `slot` (ou a mais, sem `slot`).
function ops.supports(request)
	local group = groups()[request.index]
	local calc, base = focus(request.index)
	local before = damageOf(base)
	local out = { damage = before, options = {} }
	local active = group.displaySkillList or {}
	if before <= 0 or not active[1] then return out end

	local slot = request.slot or #group.gemList + 1
	local current = group.gemList[slot]
	local used = {}
	for index, gem in ipairs(group.gemList) do
		if index ~= slot then used[nameOf(gem) or ""] = true end
	end
	local function accepts(effect)
		for _, skill in ipairs(active) do
			if calcLib.canGrantedEffectSupportActiveSkill(effect, skill) then return true end
		end
	end
	for id, data in pairs(build.data.gems) do
		local effect = data.grantedEffect
		if effect and effect.support and not effect.legacy and not used[data.name]
			and not (current and nameOf(current) == data.name) and accepts(effect) then
			group.gemList[slot] = supportGem(id, data)
			local ok, output = pcall(measure, calc)
			if ok then
				table.insert(out.options, {
					name = data.name,
					gain = gain((damageOf(output)), before),
					lineage = effect.isLineage or nil,
				})
			end
			group.gemList[slot] = current
		end
	end
	return out
end

--- O efeito de cada mod sozinho no dano da habilidade e na vida efetiva. `false`: o PoB não o lê.
function ops.mods(request)
	local config = build.configTab
	local calc, base = focus(request.index)
	local before, life = damageOf(base), base.TotalEHP
	local out = {}
	for index, lines in ipairs(request.mods) do
		local parsed, known = {}, true
		for _, line in ipairs(lines) do
			local mods, extra = modLib.parseMod(line)
			if not mods or extra then known = false break end
			for _, mod in ipairs(mods) do table.insert(parsed, mod) end
		end
		out[index] = false
		if known then
			config:BuildModList()
			for _, mod in ipairs(parsed) do config.modList:AddMod(modLib.setSource(mod, "Custom")) end
			local ok, output = pcall(measure, calc)
			if ok then
				out[index] = { damage = gain((damageOf(output)), before), life = gain(output.TotalEHP, life) }
			end
		end
	end
	config:BuildModList()
	return out
end

function handle(text)
	local request = json.decode(text)
	local ok, result = pcall(ops[request.op], request)
	if ok then return json.encode({ ok = true, result = result }) end
	return json.encode({ ok = false, detail = tostring(result) })
end
