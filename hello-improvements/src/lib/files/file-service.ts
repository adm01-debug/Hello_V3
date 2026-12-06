export class FileService {
  static async upload(file: File) { return { id: '1', name: file.name } }
  static async list() { return [] }
  static async delete(id: string) {}
}
