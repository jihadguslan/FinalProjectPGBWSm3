export class AudioManager {
    constructor() {
        this.bgm = null;
        this.sfx = {};
    }

    addSFX(name, src) {
        const audio = new Audio(src);
        this.sfx[name] = audio;
    }

    playSFX(name, volume = 1.0) {
        if (this.sfx[name]) {
            const sfxClone = this.sfx[name].cloneNode();
            sfxClone.volume = volume;
            sfxClone.play().catch((error) => {
                console.error(`Failed to play sound effect "${name}":`, error);
            });
        }
    }

    playBGM(src, volume = 1.0) {
        if (this.bgm) {
            this.bgm.pause();
            this.bgm.currentTime = 0;
        }
        this.bgm = new Audio(src);
        this.bgm.loop = true;
        this.bgm.volume = volume;
        this.bgm.play().catch((error) => {
            console.error(`Failed to play background music "${src}":`, error);
        });
    }

    stopBGM() {
        if (this.bgm) {
            this.bgm.pause();
            this.bgm.currentTime = 0;
        }
    }

    
}