#include <iostream>
#include <cstdio>
#include <ctime>
#include <string>
using namespace std;

// This is super basic.

int main() 
{
  srand(time(NULL));
  
  const string fortunes[] = {
    "Don't pursue happiness – create it.",
    "All things are difficult before they are easy.",
    "The early bird gets the worm, but the second mouse gets the cheese.",
    "Someone in your life needs a letter from you.",
    "The fortune you search for is in another cookie.",
    "Help! I'm being held prisoner in a Chinese bakery!"
  };

  int index = rand() % 6;
  
  cout << "Your cookie says: " << fortunes[index] << endl;

  cout << "Unlucky numbers: " << endl;
  for (int i = 0; i < 6; ++i)
  {
    cout << rand() % 51;
    if (i != 5) cout << " ";
  }
}