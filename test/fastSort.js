// 快速排序
// 先找到中间值，把中间值左边的大于中间值的和右边的小于中间值的交换位置，然后递归排序
function fastSort(arr, i, j) {
  if (i >= j) {
    return;
  }
  let center = i + Math.floor((j - i) / 2);
  while (i < j) {
    while (arr[i] < arr[center]) {
      i++;
    }
    while (arr[j] > arr[center]) {
      j--;
    }
    if (i < j) {
      let temp = arr[i];
      arr[i] = arr[j];
      arr[j] = temp;
      i++;
      j--;
    }
  }
  fastSort(arr, i, j);
  fastSort(arr, center, j);
}
