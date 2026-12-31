cmake_minimum_required(VERSION 3.13)
project(appmodules)

# React Native'in varsayılan uygulama kurulumu. Bu klasörün KÖKÜNE .cpp koyma: koyulursa
# kendi OnLoad.cpp'sini derlemez ve native modüller kaydedilmez.
include(${REACT_ANDROID_DIR}/cmake-utils/ReactNative-application.cmake)

find_package(hermes-engine REQUIRED CONFIG)
target_sources(${CMAKE_PROJECT_NAME} PRIVATE timezone/HermesTimezone.cpp)
target_link_libraries(${CMAKE_PROJECT_NAME} hermes-engine::libhermes)
