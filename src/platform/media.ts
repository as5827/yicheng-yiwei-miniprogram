/**
 * 媒体适配。
 *
 * 小程序用 chooseImage / previewImage，H5 端 uni 会退化成 file input，
 * 页面不用关心差异。头像上传暂不真正上云，只把本地临时路径写进资料里。
 */

export function chooseImage(count = 1): Promise<string[]> {
  return new Promise((resolve) => {
    uni.chooseImage({
      count,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const paths = (res.tempFilePaths ?? []) as string[]
        resolve(paths)
      },
      fail: () => resolve([])
    })
  })
}

export function previewImage(urls: string[], current = 0) {
  if (!urls.length) return
  uni.previewImage({ urls, current: urls[current] })
}
