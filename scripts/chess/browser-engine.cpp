#include "uci/uci.h"
#include <emscripten.h>
#include <iostream>
#include <sstream>
#include <string>

// Use the same UCI entry point as the desktop engine.
extern "C" EMSCRIPTEN_KEEPALIVE const char* choose_move(const char* moves) {
    std::string position = "position startpos";
    if (*moves) position += std::string(" moves ") + moves;
    std::istringstream commands(position + "\ngo movetime 450\nquit\n");
    std::ostringstream replies;
    auto* previousInput = std::cin.rdbuf(commands.rdbuf());
    auto* previousOutput = std::cout.rdbuf(replies.rdbuf());

    UciLoop::run();

    std::cin.rdbuf(previousInput);
    std::cout.rdbuf(previousOutput);

    static std::string move;
    move.clear();
    std::istringstream lines(replies.str());
    std::string line;
    while (std::getline(lines, line)) {
        if (line.starts_with("bestmove ")) move = line.substr(9);
    }
    return move.c_str();
}
