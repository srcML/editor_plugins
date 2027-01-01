#include <iostream>

int fun(int z) {
    z++;
    return z;
}
void foo(int& x, int* y) {
    fun(x);
    y++;
}
void main() {
    int abc = 0;
    int i = 4;
    while (i <= 10) {
        foo(abc, &i);
    }
    std::cout << i << " | " << abc << std::endl;
    std::cout << fun(i);
    abc += i;
}