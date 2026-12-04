<template>
    <div :class="['game-tag', `game-tag-${data.type}`]">

        <component :is="icon" v-if="icon"></component>

        {{ content }}

    </div>
</template>

<script src="./script.js"></script>
<style src="./style.scss" lang="scss" scoped></style>
