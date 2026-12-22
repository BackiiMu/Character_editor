extends Node2D

const RUN_SHEET: Texture2D = preload("res://assets/run-fixed.png")
const BASIC_ATTACK: Texture2D = preload("res://assets/player-basic.png")
const COMBO_ATTACK: Texture2D = preload("res://assets/player-combo.png")
const DASH_ATTACK: Texture2D = preload("res://assets/player-dash.png")
const RISE_ATTACK: Texture2D = preload("res://assets/player-rise.png")
const SLAM_ATTACK: Texture2D = preload("res://assets/player-slam.png")
const SLASH_FX: Texture2D = preload("res://assets/player-slash-fx.png")
const THRUST_FX: Texture2D = preload("res://assets/player-thrust-fx.png")
const SWEEP_FX: Texture2D = preload("res://assets/player-sweep-fx.png")
const RISE_FX: Texture2D = preload("res://assets/player-rise-fx.png")
const SLAM_FX: Texture2D = preload("res://assets/player-slam-fx.png")
const ENEMY_FX: Texture2D = preload("res://assets/enemy-slash-fx.png")
const IMPACT_FX: Texture2D = preload("res://assets/impact-fx.png")
const CATHEDRAL: Texture2D = preload("res://assets/cathedral-background.png")
const FOREGROUND: Texture2D = preload("res://assets/cathedral-foreground.png")
const WORLD_WIDTH := 1600.0
const FLOOR_Y := 282.0
const FRAME_TIME := 0.04
const GROUND_SECTIONS := [[0.0, 210.0, 282.0], [250.0, 495.0, 280.0], [520.0, 735.0, 286.0], [765.0, 970.0, 282.0], [1010.0, 1225.0, 270.0], [1260.0, 1600.0, 282.0]]
const PLATFORM_DATA := [[174.0, 244.0, 82.0], [330.0, 216.0, 130.0], [612.0, 238.0, 125.0], [742.0, 205.0, 87.0], [900.0, 223.0, 136.0], [1106.0, 200.0, 124.0], [1295.0, 224.0, 159.0]]
const ALTAR_X := [155.0, 365.0, 663.0, 1133.0]

var player: CharacterBody2D
var sprite: Sprite2D
var fx_sprite: Sprite2D
var hit_effects: Array[Dictionary] = []
var camera: Camera2D
var hud: Label
var help: Label
var message: Label
var enemies: Array[Dictionary] = []
var unlocked := [false, false, false, false]
var health := 5
var facing := 1
var attack_time := 0.0
var attack_duration := 0.0
var attack_type := ""
var attack_frame_count := 0
var attack_hits: Array[bool] = []
var frame_clock := 0.0
var dead := false
var invulnerable_time := 0.0

func _ready() -> void:
	_setup_input()
	_build_world()
	_build_player()
	_build_ui()
	_spawn_enemies()

func _setup_input() -> void:
	var bindings := {
		"move_left": [KEY_A, KEY_LEFT],
		"move_right": [KEY_D, KEY_RIGHT],
		"jump": [KEY_SPACE],
		"attack": [KEY_J],
		"combo": [KEY_Q],
		"dash": [KEY_W],
		"rise": [KEY_E],
		"slam": [KEY_R],
		"interact": [KEY_F],
		"restart": [KEY_R]
	}
	for action in bindings:
		if not InputMap.has_action(action):
			InputMap.add_action(action)
		for code in bindings[action]:
			var event := InputEventKey.new()
			event.physical_keycode = code
			InputMap.action_add_event(action, event)

func _build_world() -> void:
	var bg := Sprite2D.new()
	bg.texture = CATHEDRAL
	bg.position = Vector2(WORLD_WIDTH * 0.5, 180)
	bg.scale = Vector2(WORLD_WIDTH / 960.0, 0.75)
	bg.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	add_child(bg)
	var foreground := Sprite2D.new()
	foreground.texture = FOREGROUND
	foreground.position = Vector2(WORLD_WIDTH * 0.5, 160.0)
	foreground.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	add_child(foreground)
	for section in GROUND_SECTIONS:
		_add_platform(Vector2((section[0] + section[1]) * 0.5, section[2] + 80.0), Vector2(section[1] - section[0], 160.0), "StonePath")
	for data in PLATFORM_DATA:
		_add_platform(Vector2(data[0] + data[2] * 0.5, data[1] + 7.5), Vector2(data[2], 15.0), "RaisedStone")
	for index in range(4):
		var altar := Node2D.new()
		altar.position = Vector2(ALTAR_X[index], _ground_y(ALTAR_X[index]))
		add_child(altar)
		var column := ColorRect.new()
		column.color = Color("#67545b")
		column.position = Vector2(-7, -37)
		column.size = Vector2(14, 37)
		altar.add_child(column)
		var rune := Label.new()
		rune.text = "✦"
		rune.position = Vector2(-10, -68)
		rune.add_theme_color_override("font_color", Color("#e5c39a"))
		altar.add_child(rune)

func _add_platform(at: Vector2, size: Vector2, label: String) -> void:
	var body := StaticBody2D.new()
	body.name = label
	body.position = at
	var shape := CollisionShape2D.new()
	var rect := RectangleShape2D.new()
	rect.size = size
	shape.shape = rect
	body.add_child(shape)
	add_child(body)

func _ground_y(x: float) -> float:
	for platform in PLATFORM_DATA:
		if x >= platform[0] and x <= platform[0] + platform[2]:
			return platform[1]
	for section in GROUND_SECTIONS:
		if x >= section[0] and x <= section[1]:
			return section[2]
	return FLOOR_Y

func _build_player() -> void:
	player = CharacterBody2D.new()
	player.name = "SpearBearer"
	player.position = Vector2(40, FLOOR_Y - 24)
	player.floor_snap_length = 8
	var collision := CollisionShape2D.new()
	var capsule := CapsuleShape2D.new()
	capsule.radius = 8
	capsule.height = 42
	collision.shape = capsule
	collision.position.y = -20
	player.add_child(collision)
	sprite = Sprite2D.new()
	sprite.texture = RUN_SHEET
	sprite.hframes = 6
	sprite.vframes = 1
	sprite.frame = 0
	sprite.position = Vector2(0, -24.0)
	sprite.scale = Vector2.ONE
	sprite.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	player.add_child(sprite)
	fx_sprite = Sprite2D.new()
	fx_sprite.name = "PlayerAttackFX"
	fx_sprite.visible = false
	fx_sprite.hframes = 6
	fx_sprite.vframes = 3
	fx_sprite.scale = Vector2(0.72, 0.72)
	fx_sprite.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	fx_sprite.z_index = 2
	player.add_child(fx_sprite)
	add_child(player)
	camera = Camera2D.new()
	camera.position_smoothing_enabled = true
	camera.position_smoothing_speed = 7
	camera.limit_left = 0
	camera.limit_right = int(WORLD_WIDTH)
	camera.limit_bottom = 360
	player.add_child(camera)
	camera.make_current()

func _build_ui() -> void:
	var layer := CanvasLayer.new()
	add_child(layer)
	hud = Label.new()
	hud.position = Vector2(14, 10)
	hud.add_theme_color_override("font_color", Color("#eee4db"))
	hud.add_theme_font_size_override("font_size", 14)
	layer.add_child(hud)
	help = Label.new()
	help.position = Vector2(14, 314)
	help.add_theme_color_override("font_color", Color("#ead1b9"))
	help.add_theme_font_size_override("font_size", 12)
	layer.add_child(help)
	message = Label.new()
	message.position = Vector2(140, 278)
	message.size = Vector2(360, 26)
	message.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	message.add_theme_color_override("font_color", Color("#f1d7b7"))
	layer.add_child(message)
	_refresh_ui()

func _spawn_enemies() -> void:
	for x in [135.0, 390.0, 565.0, 680.0, 930.0, 1160.0, 1510.0]:
		var enemy := CharacterBody2D.new()
		enemy.position = Vector2(x, _ground_y(x) - 20.0)
		var shape := CollisionShape2D.new()
		var capsule := CapsuleShape2D.new()
		capsule.radius = 9
		capsule.height = 34
		shape.shape = capsule
		shape.position.y = -16
		enemy.add_child(shape)
		var art := Polygon2D.new()
		art.name = "EnemyBody"
		art.polygon = PackedVector2Array([Vector2(-9, 0), Vector2(-7, -27), Vector2(0, -36), Vector2(8, -27), Vector2(10, 0)])
		art.color = Color("#19191e")
		enemy.add_child(art)
		var eyes := ColorRect.new()
		eyes.color = Color("#a3484d")
		eyes.position = Vector2(-5, -27)
		eyes.size = Vector2(10, 2)
		enemy.add_child(eyes)
		var arm := Line2D.new()
		arm.name = "AttackArm"
		arm.points = PackedVector2Array([Vector2(2, -21), Vector2(12, -16), Vector2(20, -14)])
		arm.width = 4.0
		arm.default_color = Color("#29262b")
		arm.begin_cap_mode = Line2D.LINE_CAP_ROUND
		arm.end_cap_mode = Line2D.LINE_CAP_ROUND
		enemy.add_child(arm)
		var blade := Line2D.new()
		blade.name = "AttackBlade"
		blade.points = PackedVector2Array([Vector2(19, -14), Vector2(32, -9)])
		blade.width = 3.0
		blade.default_color = Color("#777078")
		blade.begin_cap_mode = Line2D.LINE_CAP_ROUND
		blade.end_cap_mode = Line2D.LINE_CAP_ROUND
		enemy.add_child(blade)
		var enemy_fx := Sprite2D.new()
		enemy_fx.name = "EnemyAttackFX"
		enemy_fx.texture = ENEMY_FX
		enemy_fx.hframes = 6
		enemy_fx.vframes = 3
		enemy_fx.position = Vector2(0, -16)
		enemy_fx.scale = Vector2(0.58, 0.58)
		enemy_fx.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
		enemy_fx.visible = false
		enemy_fx.z_index = 2
		enemy.add_child(enemy_fx)
		add_child(enemy)
		enemies.append({"node": enemy, "hp": 3, "cooldown": 0.0, "windup": 0.0, "strike": 0.0, "attack_done": true, "stun": 0.0, "walk_clock": 0.0})

func _physics_process(delta: float) -> void:
	if dead:
		if Input.is_action_just_pressed("restart"):
			get_tree().reload_current_scene()
		return
	_handle_input()
	invulnerable_time = maxf(0.0, invulnerable_time - delta)
	_move_player(delta)
	_update_enemies(delta)
	_update_attack(delta)
	_update_hit_effects(delta)
	_update_animation(delta)
	_refresh_ui()

func _handle_input() -> void:
	var direction := Input.get_axis("move_left", "move_right")
	if direction != 0.0:
		facing = int(signf(direction))
		player.velocity.x = direction * 175.0
	else:
		player.velocity.x = move_toward(player.velocity.x, 0.0, 1200.0 * get_physics_process_delta_time())
	if Input.is_action_just_pressed("jump") and player.is_on_floor():
		player.velocity.y = -360.0
	if Input.is_action_just_pressed("attack"):
		_start_attack("basic")
	if Input.is_action_just_pressed("combo") and unlocked[0]:
		_start_attack("combo")
	if Input.is_action_just_pressed("dash") and unlocked[1]:
		_start_attack("dash")
	if Input.is_action_just_pressed("rise") and unlocked[2]:
		_start_attack("rise")
	if Input.is_action_just_pressed("slam") and unlocked[3] and not player.is_on_floor():
		_start_attack("slam")
	if Input.is_action_just_pressed("interact"):
		_try_unlock()

func _move_player(delta: float) -> void:
	if not player.is_on_floor():
		player.velocity.y += 920.0 * delta
	player.move_and_slide()
	player.position.x = clampf(player.position.x, 20.0, WORLD_WIDTH - 20.0)
	if player.position.y > FLOOR_Y + 120.0:
		health -= 1
		player.position = Vector2(58.0, FLOOR_Y - 24.0)
		player.velocity = Vector2.ZERO
		invulnerable_time = 1.25
		_show_message("낭떠러지에서 구조됐어요 · 체력 -1")
		if health <= 0:
			dead = true
			_show_message("쓰러졌어요 · R 키로 다시 도전")

func _start_attack(kind: String) -> void:
	if attack_time > 0.0:
		var basic_progress := 1.0 - attack_time / attack_duration
		if kind == "combo" and attack_type == "basic" and basic_progress >= 0.34:
			attack_time = 0.0
		else:
			return
	if kind == "slam" and player.is_on_floor():
		return
	attack_type = kind
	var clips := {
		"basic": [BASIC_ATTACK, 12, 0.40],
		"combo": [COMBO_ATTACK, 40, 1.00],
		"dash": [DASH_ATTACK, 12, 0.40],
		"rise": [RISE_ATTACK, 12, 0.40],
		"slam": [SLAM_ATTACK, 12, 0.40]
	}
	var clip: Array = clips.get(kind, [BASIC_ATTACK, 12, 0.40])
	sprite.texture = clip[0]
	attack_frame_count = int(clip[1])
	attack_duration = float(clip[2])
	attack_time = attack_duration
	attack_hits.clear()
	attack_hits.append(false)
	if kind == "combo":
		attack_hits.append(false)
	if kind == "dash":
		player.velocity.x = facing * 580.0
	elif kind == "rise":
		player.velocity = Vector2(facing * 300.0, -430.0)
	elif kind == "slam":
		player.velocity.y = 520.0
	elif kind == "combo":
		player.velocity.x = facing * 75.0

func _update_attack(delta: float) -> void:
	if attack_time <= 0.0:
		fx_sprite.visible = false
		return
	attack_time -= delta
	var attack_progress := 1.0 - attack_time / attack_duration
	if attack_time <= 0.0:
		sprite.texture = RUN_SHEET
		sprite.hframes = 6
		sprite.vframes = 1
		sprite.frame = 0
		sprite.scale = Vector2.ONE
		sprite.position.y = -24.0
		fx_sprite.visible = false
		return
	sprite.hframes = attack_frame_count
	sprite.vframes = 1
	sprite.frame = mini(attack_frame_count - 1, int(attack_progress * attack_frame_count))
	sprite.scale = Vector2.ONE
	sprite.position.y = -24.0
	var effect_progress := attack_progress
	var effect_visible := true
	if attack_type == "combo":
		var second_swing := attack_progress >= 0.52
		effect_visible = (attack_progress >= 0.10 and attack_progress <= 0.43) or (attack_progress >= 0.52 and attack_progress <= 0.88)
		effect_progress = (attack_progress - (0.52 if second_swing else 0.10)) / 0.36
		fx_sprite.texture = SWEEP_FX if second_swing else SLASH_FX
	else:
		fx_sprite.texture = THRUST_FX if attack_type == "dash" else RISE_FX if attack_type == "rise" else SLAM_FX if attack_type == "slam" else SLASH_FX
		effect_visible = attack_progress >= 0.12 and attack_progress <= 0.88
		effect_progress = (attack_progress - 0.12) / 0.76
	fx_sprite.visible = effect_visible
	fx_sprite.frame = clampi(int(clampf(effect_progress, 0.0, 0.999) * 18.0), 0, 17)
	fx_sprite.flip_h = facing < 0
	var windows: Array = [[0.38, 0.68], [0.57, 0.77]] if attack_type == "combo" else [[0.40, 0.68]]
	for window_index in range(windows.size()):
		var window: Array = windows[window_index]
		if attack_hits[window_index] or attack_progress < float(window[0]) or attack_progress > float(window[1]):
			continue
		attack_hits[window_index] = true
		_apply_player_hit()

func _apply_player_hit() -> void:
	var reach := 82.0 if attack_type in ["dash", "rise", "slam"] else 72.0
	for enemy_data in enemies:
		var enemy_ref: Variant = enemy_data.get("node")
		if not is_instance_valid(enemy_ref) or int(enemy_data.get("hp", 0)) <= 0:
			continue
		var enemy := enemy_ref as CharacterBody2D
		var offset: Vector2 = enemy.global_position - player.global_position
		if offset.length() > reach or (attack_type != "slam" and offset.x * facing < -8):
			continue
		enemy_data["hp"] = int(enemy_data["hp"]) - (2 if attack_type in ["dash", "rise", "slam"] else 1)
		enemy_data["stun"] = 0.65
		enemy.velocity.x = facing * (150.0 if attack_type == "basic" else 235.0)
		_spawn_impact(enemy.global_position)
		if int(enemy_data["hp"]) <= 0:
			enemy.queue_free()

func _spawn_impact(at: Vector2) -> void:
	var impact := Sprite2D.new()
	impact.texture = IMPACT_FX
	impact.hframes = 6
	impact.vframes = 3
	impact.scale = Vector2(0.62, 0.62)
	impact.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	impact.position = to_local(at)
	impact.z_index = 6
	add_child(impact)
	hit_effects.append({"sprite": impact, "time": 0.0})

func _update_hit_effects(delta: float) -> void:
	for index in range(hit_effects.size() - 1, -1, -1):
		var effect: Dictionary = hit_effects[index]
		var impact: Variant = effect.get("sprite")
		if not is_instance_valid(impact):
			hit_effects.remove_at(index)
			continue
		effect["time"] = float(effect.get("time", 0.0)) + delta
		impact.frame = mini(17, int(float(effect["time"]) / 0.5 * 18.0))
		if float(effect["time"]) >= 0.5:
			impact.queue_free()
			hit_effects.remove_at(index)
		else:
			hit_effects[index] = effect

func _update_enemies(delta: float) -> void:
	for enemy_data in enemies:
		var enemy_ref: Variant = enemy_data.get("node")
		if not is_instance_valid(enemy_ref) or int(enemy_data.get("hp", 0)) <= 0:
			continue
		var enemy := enemy_ref as CharacterBody2D
		var distance := player.global_position.x - enemy.global_position.x
		var arm := enemy.get_node("AttackArm") as Line2D
		var blade := enemy.get_node("AttackBlade") as Line2D
		var attack_fx := enemy.get_node("EnemyAttackFX") as Sprite2D
		enemy_data["stun"] = maxf(0.0, float(enemy_data.get("stun", 0.0)) - delta)
		enemy_data["cooldown"] = float(enemy_data.get("cooldown", 0.0)) - delta
		var windup_before := float(enemy_data.get("windup", 0.0))
		if windup_before > 0.0:
			enemy_data["windup"] = maxf(0.0, windup_before - delta)
			if float(enemy_data["windup"]) <= 0.0:
				enemy_data["strike"] = 0.22
				enemy_data["attack_done"] = false
		var strike_before := float(enemy_data.get("strike", 0.0))
		if strike_before > 0.0:
			enemy_data["strike"] = maxf(0.0, strike_before - delta)
		if float(enemy_data["stun"]) > 0.0:
			enemy.velocity.x = move_toward(enemy.velocity.x, 0.0, 380.0 * delta)
		elif absf(distance) < 180.0:
			if absf(distance) > 32.0:
				enemy.velocity.x = signf(distance) * 27.0
			else:
				enemy.velocity.x = 0.0
				if float(enemy_data["cooldown"]) <= 0.0 and float(enemy_data["windup"]) <= 0.0 and float(enemy_data["strike"]) <= 0.0:
					enemy_data["windup"] = 0.48
					enemy_data["cooldown"] = 1.45
			if float(enemy_data["strike"]) > 0.0 and float(enemy_data["strike"]) <= 0.12 and not bool(enemy_data.get("attack_done", true)):
				enemy_data["attack_done"] = true
				if absf(distance) < 48.0 and invulnerable_time <= 0.0:
					health -= 1
					invulnerable_time = 1.1
					player.velocity.x = signf(distance) * 190.0
					player.velocity.y = -115.0
					enemy.velocity.x = -signf(distance) * 125.0
					_show_message("피격! 잠시 무적 · 적을 밀어냈어요")
					if health <= 0:
						dead = true
						_show_message("쓰러졌어요 · R 키로 다시 도전")
		enemy.scale.x = -1.0 if distance < 0.0 else 1.0
		var moving := absf(enemy.velocity.x) > 3.0
		if moving:
			enemy_data["walk_clock"] = float(enemy_data.get("walk_clock", 0.0)) + delta * 10.0
		var phase := 0.0
		if float(enemy_data["windup"]) > 0.0:
			phase = 1.0 - float(enemy_data["windup"]) / 0.48
		elif float(enemy_data["strike"]) > 0.0:
			phase = 1.0 + (0.22 - float(enemy_data["strike"])) / 0.22
		var pullback := float(enemy_data["windup"]) > 0.0
		var swinging := float(enemy_data["strike"]) > 0.0
		attack_fx.visible = swinging
		if swinging:
			attack_fx.frame = clampi(int((1.0 - float(enemy_data["strike"]) / 0.22) * 18.0), 0, 17)
		var hand := Vector2(21, -13) if not pullback else Vector2(-12, -24)
		if swinging:
			hand = Vector2(28, -9)
		arm.points = PackedVector2Array([Vector2(2, -21), Vector2(11, -18 if pullback else -16), hand])
		blade.points = PackedVector2Array([hand, hand + (Vector2(13, 5) if swinging else Vector2(12, -8))])
		blade.default_color = Color("#bc725d") if swinging else Color("#777078")
		var body := enemy.get_node("EnemyBody") as Polygon2D
		body.rotation = -0.12 if pullback else (0.16 if swinging else 0.025 * sin(float(enemy_data["walk_clock"])))
		enemy.move_and_slide()

func _update_animation(delta: float) -> void:
	frame_clock += delta
	if attack_time <= 0.0:
		sprite.texture = RUN_SHEET
		sprite.hframes = 6
		sprite.vframes = 1
		sprite.scale = Vector2.ONE
		sprite.position.y = -24.0
		sprite.frame = int(frame_clock / FRAME_TIME) % 6 if absf(player.velocity.x) > 12.0 else 0
	sprite.flip_h = facing < 0

func _try_unlock() -> void:
	for index in range(unlocked.size()):
		if unlocked[index]:
			continue
		var altar_x: float = ALTAR_X[index]
		if absf(player.position.x - altar_x) > 46:
			continue
		unlocked[index] = true
		var texts := [
			"연속 찌르기 습득 · Q로 이어 공격",
			"돌진 찌르기 습득 · W로 전방 돌진",
			"승천 돌진 습득 · E로 공중에 솟기",
			"공중 내려찍기 습득 · 점프 중 R"
		]
		_show_message(texts[index])
		return
	_show_message("가까운 제단이 없어요")

func _show_message(text: String) -> void:
	message.text = text

func _refresh_ui() -> void:
	var learned := 0
	for value in unlocked:
		if value:
			learned += 1
	hud.text = "잿빛 묘역    체력 " + "♥".repeat(maxi(0, health)) + "    창술 " + str(learned) + "/4"
	help.text = "A/D 이동 · Space 점프 · J 공격 · Q 연계 · W 돌진 · E 승천\nR 공중 내려찍기 · F 제단"
	if unlocked[0]:
		help.text = help.text.replace("Q 연계", "Q 연계(해금)")
	if unlocked[1]:
		help.text = help.text.replace("W 돌진", "W 돌진(해금)")
	if unlocked[2]:
		help.text = help.text.replace("E 승천", "E 승천(해금)")
	if unlocked[3]:
		help.text = help.text.replace("R 공중 내려찍기", "R 내려찍기(해금)")

func _draw() -> void:
	pass
