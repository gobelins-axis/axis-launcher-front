<template>
    <div class="page-home">

        <GameList ref="gameList" :games="games" @selectGame="selectGameHandler" />

        <Inputs ref="inputs" :inputs="inputs" />

        <GameSplashScreen ref="gameSplashScreen" :data="selectedGame" />

        <AlternativeControllerNotification ref="alternativeNotification" :can-open="!!toolsGame" @open="openInputDebugger" />

    </div>
</template>

<script src="./home/script.js"></script>
<style src="./home/style.scss" lang="scss" scoped></style>
