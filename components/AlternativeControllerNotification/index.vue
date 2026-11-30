<template>
    <div class="alternative-controller-notification">

        <div class="tag">Manette alternative</div>

        <div class="title">{{ isConnected ? 'Nouvelle manette connectée' : 'Manette déconnectée' }}</div>

        <div class="name">{{ name }}</div>

        <InputIndicator v-if="canOpen" class="action" :input="action" />

    </div>
</template>

<script src="./script.js"></script>
<style src="./style.scss" lang="scss" scoped></style>
