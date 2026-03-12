# Parallax.js

Simple parallax scrolling effect implemented as a jQuery plugin.

**Author:** Abhilash Sahoo  
**Repository:** [github.com/abhilashsahoo/parallax](https://github.com/abhilashsahoo/parallax)

## Setup

Download or clone the repo, then include the script after jQuery (compatible with jQuery >= 1.7):

```html
<script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>
<script src="parallax.js"></script>
```

## Usage

Use `<!DOCTYPE html>` at the top of your document.

### Via data attributes

Add `data-parallax="scroll"` and set the image with `data-image-src`:

```html
<div class="parallax-window" data-parallax="scroll" data-image-src="/path/to/image.jpg"></div>
```

### Via JavaScript

```javascript
$('.parallax-window').parallax({ imageSrc: '/path/to/image.jpg' });
```

### Styling

Parallax elements and layers below them should be transparent. Give the container a minimum height:

```css
.parallax-window {
  min-height: 400px;
  background: transparent;
}
```

### Dynamic pages

If the DOM changes after init, refresh the effect:

```javascript
jQuery(window).trigger('resize').trigger('scroll');
```

## Options

| Option        | Type    | Default   | Description |
|---------------|---------|-----------|-------------|
| imageSrc      | string  | null      | Path to the parallax image. |
| naturalWidth  | number  | auto      | Natural image width (optional). |
| naturalHeight | number  | auto      | Natural image height (optional). |
| position      | string  | center center | Like CSS background-position (e.g. `top left`, `50px 0`). |
| positionX     | string  | center    | Horizontal position. |
| positionY     | string  | center    | Vertical position. |
| speed         | float   | 0.2       | Parallax speed (0 = fixed, 1 = same as scroll). |
| zIndex        | number  | -100      | z-index of the mirror element. |
| bleed         | number  | 0         | Extra pixels above/below to hide scroll jitter. |
| iosFix        | boolean | true      | Use static background on iOS. |
| androidFix    | boolean | true      | Use static background on Android. |
| overScrollFix | boolean | false     | Fix over-scroll in Safari. |
| mirrorContainer | string | 'body'    | Container for the mirror element. |

Data attributes: use `data-image-src`, `data-speed`, `data-z-index`, etc. (camelCase becomes kebab-case).

## License

MIT © Abhilash Sahoo
