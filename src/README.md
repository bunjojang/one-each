# 그림 만드는 코드

게임은 `img/`의 WebP만 쓴다. 이 폴더는 그림을 고칠 때만 필요하다. Python 3(numpy, numba, scipy, opencv-python, pillow)와 Node가 있어야 한다.

이 폴더에서 `mkdir hd out` 뒤:

1. `node dump.mjs`: 인물 자세를 도형 목록 `hd/shapes.json`으로 뽑는다. 얼굴, 옷, 자세는 여기서 고친다.
2. `python3 atlas.py`: `celfig.py`가 두 톤 채색과 먹선으로 칠해 `out/actors.webp`와 위치표 `out/atlas.json`(art.js의 `FR`에 붙여 넣는다)을 만든다.
3. `python3 bg_game.py out`: `brush.py`의 과슈 붓으로 배경을 칠한다. `sky far mid town play plat fore` × 시간대 0(해 질 녘) 1(밤) 2(붉은 새벽). 색은 파일 위쪽 `B`에서 고친다.

게임 1단위 = 그림 5px. 칼바람, 불꽃, 먼지, 안개, 햇살, 표시는 `draw.js`가 실시간으로 그린다.
