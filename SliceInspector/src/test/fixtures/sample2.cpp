#include <iostream>

void foo(int b) {
    std::cout << b + 4 << std::endl;
}

int main() {
    int a = 0;
    foo(a);
    return 0;
}