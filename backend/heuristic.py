import random
def get_heuristic_value(node):
    windows = get_all_windows(node.board)
    player1_score = 0 #AI score ( 2nd move)
    player2_score = 0 #human score ( 1st move)
    point_base = 10 
    center_col = [row[3] for row in node.board]
    player1_score += center_col.count(1) * 5
    player2_score -= center_col.count(2) * 5 
    for i in range(6):
        if i % 2 ==0: # even rows add for AI 
            player1_score += node.board[i].count(1) * 5
        else: # odd rows add for human
            player2_score -= node.board[i].count(2) * 5
    for window in windows:
        count_player1 = window.count(1)
        count_player2 = window.count(2)
        if count_player1 == 0 :
            if count_player2 == 4:
                player2_score -= point_base ** 3
            elif count_player2 == 3 :
                player2_score -= point_base ** 2
            elif count_player2 == 2 :
                player2_score -= point_base ** 1
            elif count_player2 == 1:
                player2_score -= point_base ** 0
        if count_player2 == 0 :
            if count_player1 == 4:
                player1_score += point_base ** 3
            elif count_player1 == 3 :
                player1_score += point_base ** 2
            elif count_player1 == 2 :
                player1_score += point_base ** 1
            elif count_player1 == 1:
                player1_score += point_base ** 0
    return player1_score  + player2_score 
def get_all_windows(board):
    rows = len(board)
    cols = len(board[0])
    windows = []

    for r in range(rows):
        for c in range(cols - 3):
            windows.append([board[r][c + i] for i in range(4)])

    for r in range(rows - 3):
        for c in range(cols):
            windows.append([board[r + i][c] for i in range(4)])

    for r in range(rows - 3):
        for c in range(cols - 3):
            windows.append([board[r + i][c + i] for i in range(4)])

    for r in range(3, rows):
        for c in range(cols - 3):
            windows.append([board[r - i][c + i] for i in range(4)])

    return windows
if __name__ == "__main__":
    board = [
        [0, 0, 0, 0, 0, 0, 0],
        [0, 1, 2, 1, 2, 1, 0],
        [0, 2, 1, 2, 1, 2, 0],
        [0, 1, 2, 1, 2, 1, 0],
        [0, 2, 1, 2, 1, 2, 0],
        [0, 1, 2, 1, 2, 1, 0]
    ]

    windows = get_all_windows(board)
    i = 0
    for window in windows:
        if i < 4 * 6:
            print(f" h Window {i}: ", end="")
        elif i < 4 * 6 + 3 * 7:
            print(f" v Window {i}: ", end="")
        elif i < 4 * 6 + 3 * 7 + 3 * 4:
            print(f" d Window {i}: ", end="")
        else:
            print(f" ad Window {i}: ", end="")
        i += 1
        print(window)
    heuristic_value = get_heuristic_value(node=type('Node',(), {'board': board})())
    print("Heuristic value:", heuristic_value)
    
    #Enhancing Heuristic Ideas:
    # 1. increase the values of the middle column
    # 2. increase the values of human slightly when connecting 3 disks to make sure that the AI perevents the human from winning