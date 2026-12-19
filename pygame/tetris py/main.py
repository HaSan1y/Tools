import pygame
import random
import pyglet
import sys
from pathlib import Path
# creating the data structure for pieces
# setting up global vars
# functions
# - create_grid
# - draw_grid
# - draw_window
# - rotating shape in main
# - setting up the main
# """
# 10 x 20 square grid
# shapes: S, Z, J, Q, H, L, T
# represented in order by 0 - 6
# """

# somehow it still works despite the red and yellow flag


pygame.mixer.pre_init(frequency=44100, size=-16, channels=2, buffer=512)
pygame.init()
if pygame.mixer.get_init() is None:
    pygame.mixer.init()
pygame.font.init()
ASSET_DIR = Path(__file__).resolve().parent
SCORE_PATH = Path(sys.executable).resolve().parent / "score.txt" if getattr(sys, "frozen", False) else ASSET_DIR / "score.txt"
# GLOBALS VARS
s_width = 800
s_height = 700
play_width = 300  # meaning 300 // 10 = 30 width per block
play_height = 600  # meaning 600 // 20 = 20 height per block
block_size = 30
top_left_x = (s_width - play_width) // 2
top_left_y = s_height - play_height
# SHAPE FORMATS
S = [['.....',
      '.....',
      '..00.',
      '.00..',
      '.....'],
     ['.....',
      '..0..',
      '..00.',
      '...0.',
      '.....']]
Z = [['.....',
      '.....',
      '.00..',
      '..00.',
      '.....'],
     ['.....',
      '..0..',
      '.00..',
      '.0...',
      '.....']]
J = [['.....',
      '..0..',
      '..0..',
      '..0..',
      '..0..'],
     ['.....',
      '0000.',
      '.....',
      '.....',
      '.....']]
Q = [['.....',
      '.....',
      '.00..',
      '.00..',
      '.....']]
H = [['.....',
      '.0...',
      '.000.',
      '.....',
      '.....'],
     ['.....',
      '..00.',
      '..0..',
      '..0..',
      '.....'],
     ['.....',
      '.....',
      '.000.',
      '...0.',
      '.....'],
     ['.....',
      '..0..',
      '..0..',
      '.00..',
      '.....']]
L = [['.....',
      '...0.',
      '.000.',
      '.....',
      '.....'],
     ['.....',
      '..0..',
      '..0..',
      '..00.',
      '.....'],
     ['.....',
      '.....',
      '.000.',
      '.0...',
      '.....'],
     ['.....',
      '.00..',
      '..0..',
      '..0..',
      '.....']]
T = [['.....',
      '..0..',
      '.000.',
      '.....',
      '.....'],
     ['.....',
      '..0..',
      '..00.',
      '..0..',
      '.....'],
     ['.....',
      '.....',
      '.000.',
      '..0..',
      '.....'],
     ['.....',
      '..0..',
      '.00..',
      '..0..',
      '.....']]

shapes = [S, Z, H, Q, J, L, T]
shape_colors = [(0, 255, 0), (255, 0, 0), (0, 255, 255), (255, 255, 0), (255, 165, 0), (0, 0, 255), (128, 0, 128)]
# index 0 - 6 represent shape


class Piece(object):
    def __init__(self, x, y, shape):
        self.x = x
        self.y = y
        self.shape = shape
        self.color = shape_colors[shapes.index(shape)]
        self.rotation = 0


def create_grid(locked_pos=None):
    if locked_pos is None:
        locked_pos = {}
    grid = [[(0, 0, 0) for _ in range(10)] for _ in range(20)]
    for i in range(len(grid)):
        for j in range(len(grid[i])):
            if (j, i) in locked_pos:
                c = locked_pos[(j, i)]
                grid[i][j] = c
    return grid


def convert_shape_format(shape):
    positions = []
    format1 = shape.shape[shape.rotation % len(shape.shape)]
    for i, line in enumerate(format1):
        row = list(line)
        for j, column in enumerate(row):
            if column == '0':
                positions.append((shape.x + j, shape.y + i))
    for i, pos in enumerate(positions):
        positions[i] = (pos[0] - 2, pos[1] - 4)
    return positions


def valid_space(shape, grid):
    accepted_positions = [[(j, i) for j in range(10) if grid[i][j] == (0, 0, 0)] for i in range(20)]
    accepted_positions = [j for sub in accepted_positions for j in sub]
    formatted = convert_shape_format(shape)
    for pos in formatted:
        x, y = pos
        if x < 0 or x >= 10 or y >= 20:
            return False
        if y > -1 and pos not in accepted_positions:
            return False
    return True


def check_lost(positions):
    for pos in positions:
        x, y = pos
        if y < 1:
            return True
    return False


def get_shape():
    return Piece(5, 0, random.choice(shapes))


def draw_text_middle(text, color, surface):
    font = pygame.font.SysFont('arial', 123, bold=True)
    label = font.render(text, True, color)
    surface.blit(label, (top_left_x + play_width / 2 -
                         (label.get_width() / 2), top_left_y + play_height / 2 - label.get_height() / 2))


def draw_text_middle2(text, size, color, surface):
    font = pygame.font.SysFont('arial', size, bold=True)
    label = font.render(text, True, color)
    surface.blit(label, (top_left_x + play_width / 2 -
                         (label.get_width() / 2), top_left_y + play_height / 2 - label.get_height() / 2))


def draw_grid(surface, grid):
    sx = top_left_x
    sy = top_left_y
    for i in range(len(grid)):
        pygame.draw.line(surface, (128, 128, 128), (sx, sy + i * block_size), (sx + play_width, sy + i * block_size))
        for j in range(len(grid[i])):
            pygame.draw.line(surface, (128, 128, 128),
                             (sx + j * block_size, sy), (sx + j * block_size, sy + play_height))


def clear_rows(grid, locked, ind=-1):
    cleared_rows = [
        i for i, row in enumerate(grid)
        if (0, 0, 0) not in row
    ]

    for y in cleared_rows:
        for x in range(10):
            locked.pop((x, y), None)

    if cleared_rows:
        shifted = {}
        for (x, y), color in sorted(locked.items(), key=lambda item: item[0][1], reverse=True):
            rows_below = sum(cleared_y > y for cleared_y in cleared_rows)
            shifted[(x, y + rows_below)] = color
        locked.clear()
        locked.update(shifted)

    return len(cleared_rows)


def draw_next_shape(shape, surface):
    font = pygame.font.SysFont('arial', 30)
    label = font.render('Next Shape', True, (255, 255, 255))
    sx = top_left_x + play_width + 50
    sy = top_left_y + play_height / 2 - 100
    format2 = shape.shape[shape.rotation % len(shape.shape)]
    for i, line in enumerate(format2):
        row = list(line)
        for j, column in enumerate(row):
            if column == '0':
                pygame.draw.rect(surface, shape.color,
                                 (sx + j * block_size, int(sy + i * block_size), block_size, block_size), 0)
    surface.blit(label, (sx + 10, sy - 30))


def update_score(new_score):
    score = max_score()
    with SCORE_PATH.open('w') as f:
        if int(score) > new_score:
            f.write(str(score))
        else:
            f.write(str(new_score))


def max_score():
    with SCORE_PATH.open('r') as f:
        lines = f.readlines()
        score = lines[0].strip()
    return score


def scale_to_fit(image, max_width, max_height):
    scale = min(max_width / image.get_width(), max_height / image.get_height())
    size = (max(1, round(image.get_width() * scale)), max(1, round(image.get_height() * scale)))
    return pygame.transform.smoothscale(image, size)


def load_gif_frames(path, max_size):
    animation = pyglet.image.load_animation(str(path))
    frames = []
    for frame in animation.frames:
        image = frame.image
        pixels = image.get_image_data().get_data("RGBA", image.width * 4)
        surface = pygame.image.frombytes(pixels, (image.width, image.height), "RGBA").convert_alpha()
        frames.append((scale_to_fit(surface, *max_size), frame.duration or 0.1))
    return frames


def get_gif_frame(frames, started_at, now):
    if started_at is None:
        return None

    elapsed = (now - started_at) / 1000
    for image, duration in frames:
        if elapsed < duration:
            return image
        elapsed -= duration
    return None


def draw_reward_panel(surface, image, gif_frame, next_reward):
    panel = pygame.Rect(555, 10, 235, 155)
    pygame.draw.rect(surface, (20, 20, 20), panel)
    pygame.draw.rect(surface, (128, 128, 128), panel, 2)

    label_text = "MILESTONE!" if gif_frame else f"Next picture: {next_reward} points"
    label = pygame.font.SysFont('arial', 18, bold=True).render(label_text, True, (255, 255, 255))
    surface.blit(label, (panel.centerx - label.get_width() // 2, panel.y + 8))

    display_image = gif_frame or image
    surface.blit(display_image, (
        panel.centerx - display_image.get_width() // 2,
        panel.y + 36 + (105 - display_image.get_height()) // 2,
    ))


def draw_window(surface, grid, score=0, last_score=0, reward_image=None, gif_frame=None, next_reward=50):
    surface.fill((0, 0, 0))
    if reward_image is not None:
        draw_reward_panel(surface, reward_image, gif_frame, next_reward)
    pygame.font.init()
    font = pygame.font.SysFont('arial', 34)
    label = font.render('Broken_Tetris', True, (255, 255, 255))
    surface.blit(label, (top_left_x + play_width / 2 - (label.get_width() / 2), 30))
    # current score
    label = font.render('High Score:' + str(last_score), True, (255, 255, 255))
    score_label = font.render('Score:' + str(score), True, (255, 255, 255))
    sx = top_left_x - 260
    sy = top_left_y + 200
    surface.blit(label, (sx + 20, sy + 160))
    surface.blit(score_label, (sx + 20, sy + 200))
    # last score
    for i in range(len(grid)):
        for j in range(len(grid[i])):
            pygame.draw.rect(surface, grid[i][j],
                             (top_left_x + j * block_size, top_left_y + i * block_size, block_size, block_size), 0)
    pygame.draw.rect(surface, (255, 0, 0), (top_left_x, top_left_y, play_width, play_height), 4)
    draw_grid(surface, grid)


def main():
    last_score = max_score()
    locked_positions = {}
    create_grid(locked_positions)
    change_piece = False
    run = True
    current_piece = get_shape()
    next_piece = get_shape()
    clock = pygame.time.Clock()
    fall_time = 0
    fall_speed = 0.25
    level_time = 0
    score = 0
    picture_index = 0
    next_reward = 50
    gif_started_at = None
    while run:
        grid = create_grid(locked_positions)
        fall_time += clock.get_rawtime()
        level_time += clock.get_rawtime()
        clock.tick()
        if level_time / 1000 > 4.5:
            level_time = 0
            if fall_speed > 0.12:
                fall_speed -= 0.004
        if fall_time / 1000 > fall_speed:
            fall_time = 0
            current_piece.y += 1
            if not (valid_space(current_piece, grid)) and current_piece.y > 0:
                current_piece.y -= 1
                change_piece = True
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                run = False
            if event.type == pygame.KEYDOWN:
                if event.key == pygame.K_LEFT:
                    current_piece.x -= 1
                    if not (valid_space(current_piece, grid)):
                        current_piece.x += 1
                if event.key == pygame.K_RIGHT:
                    current_piece.x += 1
                    if not (valid_space(current_piece, grid)):
                        current_piece.x -= 1
                if event.key == pygame.K_DOWN:
                    current_piece.y += 1
                    if not (valid_space(current_piece, grid)):
                        current_piece.y -= 1
                if event.key == pygame.K_UP:
                    current_piece.rotation += 1
                    if not (valid_space(current_piece, grid)):
                        current_piece.rotation -= 1
        shape_pos = convert_shape_format(current_piece)
        for i in range(len(shape_pos)):
            x, y = shape_pos[i]
            if y > -1:
                grid[y][x] = current_piece.color
        if change_piece:
            for pos in shape_pos:
                p = (pos[0], pos[1])
                locked_positions[p] = current_piece.color
            sounds["fall"].play()
            current_piece = next_piece
            next_piece = get_shape()
            change_piece = False
            cleared = clear_rows(grid, locked_positions)
            score += cleared * 10
            if cleared:
                sounds["line" if cleared == 1 else "clear"].play()
            while score >= next_reward:
                picture_index = (picture_index + 1) % len(reward_pictures)
                next_reward += 50
                gif_started_at = pygame.time.get_ticks()
                sounds["success"].play()
        gif_frame = get_gif_frame(gif_frames, gif_started_at, pygame.time.get_ticks())
        draw_window(win, grid, score, int(last_score), reward_pictures[picture_index], gif_frame, next_reward)
        draw_next_shape(next_piece, win)
        pygame.display.update()

        if check_lost(locked_positions):
            sounds["gameover"].play()
            draw_text_middle('You LOST!', (255, 255, 255), win)
            win.blit(dragon_girl, (0, 0))
            pygame.display.update()
            # display.update() must be direct! after blit,win, or else it will skip the whole function
            pygame.time.delay(2500)
            update_score(score)
            run = False


def main_menu():
    run = True
    while run:
        win.fill((0, 0, 0))
        draw_text_middle2('Press Any Key To Play', 45, (255, 255, 255), win)
        win.blit(fox_girl, (0, 0))
        win.blit(elf, (500, 500))
        pygame.display.update()
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                run = False
            if event.type == pygame.KEYDOWN:
                sounds["selection"].play()
                main()
    pygame.quit()


win = pygame.display.set_mode((s_width, s_height))
pygame.display.set_caption('Broken_Tetris  shit is broken, Muumuu')
fox_girl = pygame.image.load(ASSET_DIR / "a1.jpg").convert()
dragon_girl = pygame.image.load(ASSET_DIR / "a2.jpg").convert()
mage = pygame.image.load(ASSET_DIR / "a3.jpg").convert()
elf = pygame.image.load(ASSET_DIR / "a4.jpg").convert()
reward_pictures = [
    scale_to_fit(image, 215, 105)
    for image in (fox_girl, dragon_girl, mage, elf)
]
gif_frames = load_gif_frames(ASSET_DIR / "a5.gif", (215, 105))
sounds = {
    name: pygame.mixer.Sound(ASSET_DIR / "tet" / f"{name}.wav")
    for name in ("selection", "fall", "gameover", "line", "success", "clear")
}
for sound in sounds.values():
    sound.set_volume(0.65)

if __name__ == "__main__":
    main_menu()
